// Hero page settings. On GitHub Pages you can leave everything empty:
// the page works out the repo from its own address.
window.CHAT_RAID_PANEL = {
  title: "Chat Raiders",
  // Only needed when the page is NOT served from GitHub Pages
  // (for example inside a Twitch extension): "yourname/reponame"
  repo: "taxfree007/chat-raid-heroes",
  // To let viewers play by clicking: the Client ID of a Twitch application whose
  // OAuth Redirect URL is this page's address. A Client ID is public, not a
  // password. Leave it empty to turn the login off.
  twitchClientId: "ibl1pi620foex2f0n7l2n6tqk1fpcr",
  // The channel whose chat the buttons write to. Empty: the channel the hero
  // data came from.
  channel: "",
  // The name shown over the top list. It is only a label: nothing resets with it.
  season: "Season 1",
  // The Hall of Fame: the seasons that are over, the newest first. file is where that season's heroes were saved.
  pastSeasons: [
    { name: "Beta season", file: "characters.json" },
  ],
  // The colours visitors start with: "tavern", "midnight", "forest", "crimson", "arcane" or "slate".
  theme: "tavern",
  // The font visitors start with: "classic", "modern", "storybook", "friendly", "bold" or "terminal".
  font: "classic",
  // The two rows of colour and font buttons under the header. false hides them, and everyone sees what is set above.
  themePicker: true,
  // Where the boxes stand for a visitor who has not arranged them (Boxes → Arrange) and after Reset: the streamer's own
  // Free layout, made on a 1920 px wide screen. x is from the middle of the page, y from its top, w and h a size set by
  // hand. It is used only where all of it fits across the screen; on a narrower one (and on phones and in the Twitch
  // panel) the boxes start in their columns. null: always start in the columns.
  layout: {
    mode: "free",
    pos: {
      topbar: { x: -665, y: 0 }, mainbox: { x: -235, y: 0 }, heroes: { x: 195, y: 0 },
      top: { x: -826, y: 20 }, trialrec: { x: -826, y: 690 }, battlelog: { x: -516, y: 240 },
      quests: { x: -665, y: 210, w: 420, h: 190 }, mountbox: { x: -665, y: 420, w: 420, h: 270 }, achbox: { x: -545, y: 710 },
      skillbox: { x: 195, y: 360, w: 420 }, drops: { x: 195, y: 560, w: 420, h: 230 },
      stmade: { x: 224, y: 10 }, stnow: { x: 534, y: 10 },
    },
    // which box is drawn over which where they overlap: the last one is on top
    F: ["stmade", "stnow", "battlelog", "top", "trialrec", "topbar", "mainbox", "quests", "mountbox", "skillbox", "heroes", "drops", "achbox"],
  },
};
