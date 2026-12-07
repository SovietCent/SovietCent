/* Site configuration.
   Edit these values and nothing else needs to change. */

window.PORTAL = {
  // Discord invitation for the community that runs the simulation.
  discordInvite: "https://discord.gg/SpPFtWF3gd",

  // Offset from UTC used by the clock in the top bar.
  moscowOffsetHours: 3,

  // Supabase project that handles Discord sign-in. The key below is the
  // publishable (browser) key and is safe to ship: access is enforced by
  // row level security in the database, never by this key.
  supabaseUrl: "https://lbovsojojxzmrrqnrmcb.supabase.co",
  supabaseKey: "sb_publishable_r-MUq0sdhwyQAOp7zN34sw_vKS5RFUP"
};
