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
};
