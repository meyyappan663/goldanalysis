/**
 * SonaWise AI - Supabase & Auth Integration Module
 * Handles Supabase User Auth (Sign Up, Sign In, Sign Out) and Saved Quotes Database
 * Includes seamless fallback to local persistent storage when keys are not configured.
 */

// Configurable Supabase credentials
const SUPABASE_URL = window.SONAWISE_CONFIG?.SUPABASE_URL || "https://lxnplsxvlmsxcevysyqc.supabase.co";
const SUPABASE_ANON_KEY = window.SONAWISE_CONFIG?.SUPABASE_ANON_KEY || "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imx4bnBsc3h2bG1zeGNldnlzeXFjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODc0OTY2MjAsImV4cCI6MjEwMzA3MjYyMH0.-rgWixZqfbWhfWZR9rYLqJSeFPoy8M4hsjgadQ2ahVs";

let supabaseClient = null;

// Initialize Supabase Client if library is available
function initSupabase() {
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    try {
      if (SUPABASE_URL !== "https://your-project.supabase.co") {
        supabaseClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
        console.log("⚡ Supabase Client Initialized Successfully!");
      }
    } catch (e) {
      console.warn("Supabase init error, defaulting to local persistence:", e);
    }
  }
}

// Local Storage Fallback Helpers
const LOCAL_STORAGE_USER_KEY = 'sonawise_user_session';
const LOCAL_STORAGE_QUOTES_KEY = 'sonawise_saved_quotes';

const AuthService = {
  // Check if Supabase is active
  isSupabaseConfigured() {
    return supabaseClient !== null;
  },

  // Get current logged-in user
  async getCurrentUser() {
    if (supabaseClient) {
      const { data: { user }, error } = await supabaseClient.auth.getUser();
      if (user && !error) {
        return {
          id: user.id,
          email: user.email,
          name: user.user_metadata?.full_name || user.email.split('@')[0],
          isSupabase: true
        };
      }
    }
    // Fallback to localStorage session
    const saved = localStorage.getItem(LOCAL_STORAGE_USER_KEY);
    return saved ? JSON.parse(saved) : null;
  },

  // Register new user
  async register(email, password, fullName) {
    if (supabaseClient) {
      const { data, error } = await supabaseClient.auth.signUp({
        email,
        password,
        options: {
          data: { full_name: fullName }
        }
      });
      if (error) throw error;
      const userObj = {
        id: data.user.id,
        email: data.user.email,
        name: fullName || email.split('@')[0],
        isSupabase: true
      };
      return userObj;
    }

    // Local Storage Mock Auth
    const existingUsers = JSON.parse(localStorage.getItem('sonawise_registered_users') || '[]');
    if (existingUsers.some(u => u.email === email)) {
      throw new Error("An account with this email already exists.");
    }

    const newUser = {
      id: 'usr_' + Date.now(),
      email,
      password, // Note: For local demo fallback only
      name: fullName || email.split('@')[0],
      createdAt: new Date().toISOString()
    };

    existingUsers.push(newUser);
    localStorage.setItem('sonawise_registered_users', JSON.stringify(existingUsers));

    const sessionUser = { id: newUser.id, email: newUser.email, name: newUser.name, isSupabase: false };
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  },

  // Login existing user
  async login(email, password) {
    if (supabaseClient) {
      const { data, error } = await supabaseClient.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;
      const userObj = {
        id: data.user.id,
        email: data.user.email,
        name: data.user.user_metadata?.full_name || email.split('@')[0],
        isSupabase: true
      };
      return userObj;
    }

    // Local Storage Mock Auth
    const existingUsers = JSON.parse(localStorage.getItem('sonawise_registered_users') || '[]');
    const matchedUser = existingUsers.find(u => u.email === email && u.password === password);

    // Also allow demo account auto-login
    if (!matchedUser && email === 'demo@sonawise.ai' && password === 'gold1234') {
      const demoUser = { id: 'usr_demo', email: 'demo@sonawise.ai', name: 'Alex Parker', isSupabase: false };
      localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(demoUser));
      return demoUser;
    }

    if (!matchedUser) {
      throw new Error("Invalid email or password. Use demo@sonawise.ai / gold1234 or register a new account.");
    }

    const sessionUser = { id: matchedUser.id, email: matchedUser.email, name: matchedUser.name, isSupabase: false };
    localStorage.setItem(LOCAL_STORAGE_USER_KEY, JSON.stringify(sessionUser));
    return sessionUser;
  },

  // Logout user
  async logout() {
    if (supabaseClient) {
      await supabaseClient.auth.signOut();
    }
    localStorage.removeItem(LOCAL_STORAGE_USER_KEY);
  }
};

const QuotesService = {
  // Save a calculation quote report
  async saveQuote(quoteData) {
    const user = await AuthService.getCurrentUser();
    if (!user) throw new Error("You must be logged in to save quote reports.");

    const quoteRecord = {
      id: 'q_' + Date.now(),
      user_id: user.id,
      title: quoteData.title || `${quoteData.weight}g ${quoteData.karat} Gold Estimate`,
      item_weight: quoteData.weight,
      karat: quoteData.karat,
      spot_rate: quoteData.spotRate,
      making_charges_pct: quoteData.makingPct,
      wastage_pct: quoteData.wastagePct,
      gst_pct: quoteData.gstPct,
      pure_gold_value: quoteData.meltValue,
      fairness_score: quoteData.fairnessScore,
      total_quoted: quoteData.totalQuoted,
      currency: quoteData.currency || 'USD',
      created_at: new Date().toISOString()
    };

    if (supabaseClient && user.isSupabase) {
      const { data, error } = await supabaseClient
        .from('quotes')
        .insert([quoteRecord]);
      if (error) {
        console.warn("Supabase insert failed, saving to local fallback:", error);
      } else {
        return data;
      }
    }

    // Local Storage Fallback
    const quotes = JSON.parse(localStorage.getItem(LOCAL_STORAGE_QUOTES_KEY) || '[]');
    quotes.unshift(quoteRecord);
    localStorage.setItem(LOCAL_STORAGE_QUOTES_KEY, JSON.stringify(quotes));
    return quoteRecord;
  },

  // Fetch saved quotes
  async getQuotes() {
    const user = await AuthService.getCurrentUser();
    if (!user) return [];

    if (supabaseClient && user.isSupabase) {
      const { data, error } = await supabaseClient
        .from('quotes')
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      if (!error && data) return data;
    }

    const quotes = JSON.parse(localStorage.getItem(LOCAL_STORAGE_QUOTES_KEY) || '[]');
    return quotes.filter(q => q.user_id === user.id);
  },

  // Delete quote
  async deleteQuote(quoteId) {
    const user = await AuthService.getCurrentUser();
    if (!user) return;

    if (supabaseClient && user.isSupabase) {
      await supabaseClient.from('quotes').delete().eq('id', quoteId);
    }

    let quotes = JSON.parse(localStorage.getItem(LOCAL_STORAGE_QUOTES_KEY) || '[]');
    quotes = quotes.filter(q => q.id !== quoteId);
    localStorage.setItem(LOCAL_STORAGE_QUOTES_KEY, JSON.stringify(quotes));
  }
};

// Export to window scope so it works standalone in browsers without CORS module errors
window.AuthService = AuthService;
window.QuotesService = QuotesService;

// Auto-run init on load
if (typeof window !== 'undefined') {
  window.addEventListener('DOMContentLoaded', initSupabase);
}
