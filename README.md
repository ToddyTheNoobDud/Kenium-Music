<p align="center">
  <img src="assets/hellokeniumuser.webp" alt="Kenium banner" width="100%">
</p>

# Kenium

A free, open-source music bot for Discord. Play music with your friends, queue tracks, look up lyrics, and change the sound with filters. No paywalls, no vote prompts.

<p align="center">
  <a href="https://github.com/ToddyTheNoobDud/Kenium-Music">
    <img src="https://img.shields.io/github/stars/ToddyTheNoobDud/Kenium-Music?style=social" alt="GitHub Stars">
  </a>
  <a href="https://github.com/ToddyTheNoobDud/Kenium-Music/fork">
    <img src="https://img.shields.io/github/forks/ToddyTheNoobDud/Kenium-Music?style=social" alt="GitHub Forks">
  </a>
  <a href="https://github.com/ToddyTheNoobDud/Kenium-Music/issues">
    <img src="https://img.shields.io/github/issues/ToddyTheNoobDud/Kenium-Music" alt="Open Issues">
  </a>
  <a href="https://github.com/ToddyTheNoobDud/Kenium-Music/graphs/contributors">
    <img src="https://img.shields.io/github/contributors/ToddyTheNoobDud/Kenium-Music" alt="Contributors">
  </a>
</p>

Kenium is a bot you host yourself. You run it on your own computer or a small server, invite it to your Discord server, and control it with slash commands like `/play`. This guide covers both sides: using the bot day to day, and setting up your own copy from scratch. No bot-making experience needed.

If you get stuck, ask in the [support server](https://discord.com/invite/K4CVv84VBC).

## Contents

- [What it can do](#what-it-can-do)
- [Watch it in action](#watch-it-in-action)
- [How it works](#how-it-works)
- [Using the bot](#using-the-bot)
- [Run your own Kenium](#run-your-own-kenium)
- [When something goes wrong](#when-something-goes-wrong)
- [Languages](#languages)
- [For developers](#for-developers)
- [Planned](#planned)
- [Contributing](#contributing)
- [Star history](#star-history)
- [License](#license)

## What it can do

- Play a song by name or by link, with suggestions while you type.
- Pull music from YouTube, Spotify, SoundCloud and Vimeo, or upload your own audio files. The exact list depends on your audio server; `/sources` shows what is enabled.
- Control the queue: shuffle, loop, skip, jump to any song, remove, clear.
- Save personal playlists in the bot, and export or import queues and playlists as files.
- Look up lyrics, or start a karaoke mode that shows each line as it is sung.
- Change the sound with filters like bassboost, nightcore, vaporwave and 8D.
- Keep the music going with autoplay, or keep the bot in the channel around the clock with 24/7 mode.
- Speak 11 languages. Each server picks its own.

## Watch it in action

<p align="center">
  <a href="https://www.youtube.com/watch?v=tSFp2ESLxyU" target="_blank">
    <img src="https://i3.ytimg.com/vi/tSFp2ESLxyU/hqdefault.jpg" alt="Kenium Tutorial - Click to watch on YouTube" width="560">
  </a>
</p>

A short tutorial that walks through the basics. Click the thumbnail to watch it on YouTube.

## How it works

Three pieces work together:

1. You type slash commands in a Discord text channel.
2. Kenium (this project) reads the command, manages the queue, playlists and server settings, and tells the audio server what to play.
3. The audio server, either Lavalink v4 or NodeLink v3, finds the track and streams it into the voice channel. Kenium never handles the audio itself.

```
You (Discord) <-> Kenium (this bot) <-> Lavalink / NodeLink (audio server) <-> YouTube, Spotify, ...
```

This is why setup involves two programs: the bot and the audio server. The bot stays light, and you can switch audio servers without changing the bot.

## Using the bot

Join a voice channel, then type `/play` with a song name or a link. Kenium joins your channel and starts playing. Most commands only work while you are in the same voice channel as the bot.

`/help` lists every command inside Discord, sorted into categories you can browse with buttons.

### Start here

| Command | What it does |
|---|---|
| `/play` | Play a song by name or link. Suggestions appear while you type. |
| `/search` | Search and pick from the results. |
| `/play-file` | Upload an audio file from your device and play it. |
| `/queue` | Show what is coming up. |
| `/nowplaying` | Show the current song. |
| `/help` | Browse every command by category. |

### Playback

| Command | What it does |
|---|---|
| `/pause`, `/resume` | Pause and unpause. |
| `/stop` | Stop the music. |
| `/skip` | Move to the next song. |
| `/previous` | Go back to the previous song. |
| `/restart` | Start the current song over. |
| `/seek` | Jump to a time in the current song. |
| `/volume` | Change the volume. |
| `/loop` | Repeat one song or the whole queue. Modes: none, song, queue. |
| `/autoplay` | Keep playing related songs when the queue runs out. |
| `/filters` | Apply a sound filter: bassboost, nightcore, vaporwave, 8D and more. Pick "clear" to reset. |
| `/247` | Toggle 24/7 mode. The bot stays in its voice channel even when idle. |

### Queue

| Command | What it does |
|---|---|
| `/shuffle` | Shuffle the queue. |
| `/jump` | Skip ahead to a song by name or position. |
| `/remove` | Remove a song from the queue. |
| `/clear` | Empty the queue. |
| `/roulette` | Play a random song from the queue. |

### Playlists and sharing

| Command | What it does |
|---|---|
| `/playlists` | Manage saved playlists: create, add, remove, view, play, delete, export, import. |
| `/export` | Save the current queue as a file. |
| `/import` | Load a queue from an exported file (txt or pdf). |
| `/grab` | Get the current song sent to your DMs. Works without joining voice. |

### Lyrics and voice extras

| Command | What it does |
|---|---|
| `/lyrics` | Look up song lyrics. |
| `/karaoke` | Follow the current song with line-by-line synced lyrics. |
| `/tts` | Speak a typed message in the voice channel. Needs a text-to-speech source enabled on your audio server. |

### Server settings and info

| Command | What it does |
|---|---|
| `/language` | Set the bot's language for this server. Admins only. |
| `/sources` | List the music sources your audio server has enabled. |
| `/status` | Show how the bot and the audio server are doing. |
| `/ping` | Check response time. |
| `/changelog` | See what is new in the bot. |
| `/invite` | Get links to the support server, GitHub and website. |
| `/destroy` | Make the bot leave voice and drop the queue. |

Good to know:

- The queue holds up to 1,000 tracks.
- Each user can save up to 6 playlists, with up to 60 songs each. Names can be up to 50 characters.
- Playlists and server settings are stored on the machine running the bot, so they survive restarts.

## Run your own Kenium

You need four things:

- A computer that stays on while you want music. Windows, macOS and Linux all work.
- A Discord account with the Manage Server permission on the server you want the bot in.
- Node.js 22.18+ on the 22.x line, Node.js 24+, or Bun 1.4+.
- An audio server, either Lavalink v4 or NodeLink v3. Step 3 covers it.

Expect two programs running side by side: the audio server and Kenium itself.

### Step 1: Create the bot on Discord

1. Go to the [Discord Developer Portal](https://discord.com/developers/applications) and click **New Application**. Give it a name. This is the name people will see in Discord.
2. Open the **Bot** tab, click **Reset Token** and copy the token. This becomes `token` in your config. Keep it secret: anyone with this token controls your bot.
3. Open **General Information** and copy the **Application ID**. This becomes `id` in your config.
4. Invite the bot to your server. Open this link in your browser, replacing `YOUR_APPLICATION_ID` with the ID from the previous step:

   ```
   https://discord.com/oauth2/authorize?client_id=YOUR_APPLICATION_ID&scope=bot%20applications.commands&permissions=70372352
   ```

   Pick your server and approve.

That link asks for View Channels, Send Messages, Embed Links, Attach Files, Read Message History, Connect and Speak, plus Change Nickname so the bot can tag itself `[24/7]`. You do not need to enable any privileged intents in the portal.

### Step 2: Install Node.js or Bun

For Node.js, install a [current LTS release](https://nodejs.org/) and check `node --version`. Then continue to Step 3.

For Bun, use the command for your platform below.

macOS and Linux:

```bash
curl -fsSL https://bun.sh/install | bash
```

Windows (PowerShell):

```powershell
powershell -c "irm bun.sh/install.ps1 | iex"
```

Check that it worked with `bun --version`.

### Step 3: Start an audio server

The audio server does the actual streaming. Pick one:

- [NodeLink v3](https://github.com/PerformanC/NodeLink) runs on Node.js and plays YouTube out of the box. Follow the [setup guide](https://nodelink.js.org/docs).
- [Lavalink v4](https://github.com/lavalink-devs/Lavalink) needs Java 17 or newer. Download a [release](https://github.com/lavalink-devs/Lavalink/releases), follow the [configuration docs](https://lavalink.dev), and add the [youtube-source plugin](https://github.com/lavalink-devs/youtube-source). Lavalink v4's built-in YouTube source is deprecated and often fails, so the plugin matters.

Whichever you pick, write down its port and password. Your bot config must match them. The usual defaults (port `2333`, password `youshallnotpass`) already match Kenium's example config. Start the audio server and leave it running in its own terminal.

### Step 4: Download Kenium

```bash
git clone https://github.com/ToddyTheNoobDud/Kenium-Music.git
cd Kenium-Music
```

No Git? Download the ZIP from the [GitHub page](https://github.com/ToddyTheNoobDud/Kenium-Music), extract it, and open a terminal inside the folder.

Run `npm install` for Node.js or `bun install` for Bun.

### Step 5: Fill in your config

```bash
cp .env.example .env
```

On Windows Command Prompt, use `copy .env.example .env` instead. Then open `.env` in any text editor and fill in your values:

| Variable | What to put |
|---|---|
| `token` | The bot token from step 1. |
| `id` | The application ID from step 1. |
| `NODE_HOST` | Where the audio server runs. `127.0.0.1` means the same machine. |
| `NODE_PORT` | The audio server's port. Default `2333`. |
| `NODE_PASSWORD` | The audio server's password. Must match its own config. |
| `NODE_NAME` | A label for the audio server. Any name works. |
| `NODE_SECURE` | `true` if the audio server uses https/wss, otherwise `false`. |

For an audio server on the same machine with default settings, it looks like this:

```env
token=your-bot-token
id=your-application-id
NODE_HOST=127.0.0.1
NODE_PORT=2333
NODE_PASSWORD=youshallnotpass
NODE_NAME=kenium-node
NODE_SECURE=false
```

### Step 6: Start the bot

Run `node index.ts` for Node.js or `bun run startBun` for Bun.

On startup Kenium logs in, connects to the audio server and registers its slash commands. In Discord, join a voice channel and type `/play` with a song name. If music plays, you are done.

Keep both programs running while you want music. `Ctrl+C` stops the bot, and it saves active players on the way out.

## When something goes wrong

| Problem | What to check |
|---|---|
| Slash commands do not appear | Commands are uploaded each time the bot starts. Make sure you invited it with the link from step 1 (it includes the `applications.commands` scope), restart the bot, and give Discord a minute. |
| The bot answers but nothing plays | The audio server must be running. Check `NODE_HOST`, `NODE_PORT`, `NODE_PASSWORD` and `NODE_SECURE` against its config, and read both terminals for errors. |
| YouTube tracks fail on Lavalink | Install the [youtube-source plugin](https://github.com/lavalink-devs/youtube-source) from step 3. |
| The bot cannot join, or joins but is silent | Check that it has Connect and Speak in that channel, and that channel permission overrides do not block it. |
| "Invalid token" at startup | Reset the token in the Developer Portal and paste the new one into `.env`. |
| `/tts` plays nothing | Your audio server needs a text-to-speech source enabled. |
| Moving to a new machine | Playlists and settings live in the `db` folder inside the bot's folder. Copy it along with your `.env`. |

Still stuck? Ask in the [support server](https://discord.com/invite/K4CVv84VBC).

## Languages

Kenium is fully translated into 11 languages:

🇺🇸 English · 🇧🇷 Brazilian Portuguese · 🇯🇵 Japanese · 🇷🇺 Russian · 🇸🇦 Arabic · 🇧🇩 Bengali · 🇪🇸 Spanish · 🇫🇷 French · 🇹🇷 Turkish · 🇹🇭 Thai · 🇮🇳 Hindi

Server admins can switch with `/language`. The translation files live in `src/languages`, and pull requests that fix wording or add a language are welcome.

## For developers

- TypeScript runs directly on Node.js and Bun.
- [Seyfert](https://seyfert.dev) v6 for Discord, with slash commands, autocomplete and component-based UIs.
- [Aqualink](https://github.com/ToddyTheNoobDud/Aqualink) v4, our own Lavalink/NodeLink client, with auto-resume and infinite reconnects.
- SQLite storage via `node:sqlite` or `bun:sqlite`. Playlists and per-server settings are saved to `db/sey.sqlite`.
- [Biome](https://biomejs.dev) for linting and formatting.

Project layout:

```
index.ts          Entry point: client, audio nodes, player events
src/commands/     Slash commands grouped by task (playback, queue, playlist, etc.)
src/events/       Gateway, guild, interaction and voice handlers
src/middlewares/  Command checks and cooldowns
src/playback/     Player connections, queue loading and now-playing messages
src/voice/        Channel permissions and 24/7 recovery
src/playlists/    Playlist files, mutations, playback and controls
src/lyrics/       Lyrics providers, matching, timestamps and karaoke views
src/storage/      SQLite, migrations and guild settings
src/languages/    Translation files
src/shared/       Common Discord helpers, translations and constants
```

Run with `npm run startNode` or `bun run startBun`. Commands upload automatically at startup and are cached in `commands.json`.

### Compiling with Bun's AOT (ahead of time compiiler.)

!! THIS REQUIRES BUN 1.5.0 ATLEAST !!

On a hosting panel that runs `bun install` followed by `bun run <Main file>`,
set **Main file** to `build.ts` for a build-only run with Bun 1.5 or newer.
It exits after compiling and never starts the bot. The panel may show the
server as stopped after a successful build. Disable automatic restarts for
this step. Subsequent runs skip compilation when the source, configuration,
lockfile, Bun revision, platform, and executable are unchanged.
Run `bun run build:aot` to force a rebuild.

Launch `./dist/kenium` (`.\dist\kenium.exe` on Windows) from the project
root. Launching from the project's `dist` folder also uses the root
`.env` and `db/`. For standalone deployments, launch from the directory
containing your `.env` and `db/`. Build on the
target platform, keep credentials outside the binary, and rebuild after
changing commands, events, or translations. Bun's AOT support is experimental.

## Planned

- More settings you can change per server.
- Better stability during long sessions without restarts.

## Contributing

- Star the repo if you like it.
- Fork it and change whatever you want.
- Open issues or send pull requests with ideas or fixes.

## Star history

<p align="center">
  <a href="https://star-history.com/#ToddyTheNoobDud/Kenium-Music&Date">
    <img src="https://api.star-history.com/svg?repos=ToddyTheNoobDud/Kenium-Music&type=Date&theme=dark" alt="Star History Chart">
  </a>
</p>

## License

Kenium is under the [MIT License](LICENSE). You can use, change, or share it, just keep the credits ❤️.

[Website](https://kenium-wtf.vercel.app/) · [Support server](https://discord.com/invite/K4CVv84VBC) · [GitHub](https://github.com/ToddyTheNoobDud/Kenium-Music)

---

<p align="center">
  Made by a solo developer, for the community.
</p>
