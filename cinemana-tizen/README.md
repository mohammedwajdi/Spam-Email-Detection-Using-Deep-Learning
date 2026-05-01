# Cinemana TV — Samsung Tizen App

Arabic streaming platform for Samsung Smart TVs, ported from the Android app.

## App Overview

**Cinemana** (سينمانا) by Shabakaty — Arabic content streaming platform.

## Screens & Features

| Screen | Description |
|--------|-------------|
| Splash | Animated logo + loading bar |
| Login | Email/password, QR login |
| Home | Hero slider, Featured Movies, TV Shows, Recently Added, Groups, Franchises |
| Movies | Full grid with filters |
| Series | Full grid with filters |
| Categories | Grid of genre categories → filtered content |
| Search | Arabic/English keyboard, recent history, tabbed results |
| Video Info | Full details: poster, meta, description, seasons/episodes, cast, comments, related |
| Player | HLS/MP4 streaming, quality picker, subtitles, skip intro, next episode auto-play |
| Watch Later | Personal list, API-synced |
| Downloads | Locally downloaded content |
| Settings | Language, quality, seek period, skip intro, subtitles, parental control |
| Profile | User info, stats, history, lists, subscriptions, notifications |

## Tech Stack

- **Platform**: Samsung Tizen TV (Web App)
- **Language**: HTML5 / CSS3 / Vanilla JavaScript (ES6+)
- **Video**: Native HTML5 `<video>` + HLS.js for HLS streams
- **API**: Cinemana REST API (`https://cinemana.shabakaty.cc/api/android/`)
- **Navigation**: Custom D-Pad spatial navigation engine
- **Fonts**: Almarai (Arabic) — Google Fonts

## Project Structure

```
cinemana-tizen/
├── config.xml          # Tizen app manifest
├── index.html          # Main HTML (all screens)
├── css/
│   ├── main.css        # Layout, typography, base styles
│   ├── components.css  # Video info, player, overlays
│   ├── navigation.css  # Focus/D-Pad visual styles
│   └── animations.css  # Screen transitions, micro-interactions
├── js/
│   ├── constants.js    # Key codes, API URLs, config
│   ├── api.js          # API client (all endpoints)
│   ├── storage.js      # LocalStorage (auth, settings, progress, cache)
│   ├── navigation.js   # D-Pad spatial navigation engine
│   ├── keyboard.js     # On-screen Arabic/English keyboard
│   ├── home.js         # Home screen (slider, content rows)
│   ├── videoInfo.js    # Video Info overlay (seasons, episodes, cast)
│   ├── player.js       # Video player (HLS, subtitles, quality)
│   ├── search.js       # Search screen + history
│   ├── categories.js   # Categories grid + filtered content
│   ├── settings.js     # Settings screen (all options)
│   ├── profile.js      # Profile screen + watch later
│   └── app.js          # Main app controller (router, auth, lifecycle)
└── images/
    ├── icon.png
    ├── icon_large.png
    └── placeholder.png
```

## Navigation (Remote Control)

| Key | Action |
|-----|--------|
| ↑↓←→ | Navigate between elements |
| Enter / OK | Select / Click |
| Back / Return | Go back / Exit |
| Play/Pause | Toggle playback |
| ⏩ Fast Forward | Skip forward (30s) |
| ⏪ Rewind | Skip backward (10s) |
| ⏭ Next Track | Next episode |
| ⏮ Prev Track | Previous episode |

## API Endpoints (Inferred from APK)

All endpoints are relative to `https://cinemana.shabakaty.cc/api/android/`:

| Endpoint | Purpose |
|----------|---------|
| `videos/getVideos` | Home page sections (slider, featured, recent, groups) |
| `videos/getVideoInfo` | Full video metadata |
| `videos/getTranscodeFiles` | Stream URLs / quality options |
| `videos/getSubtitles` | Subtitle tracks |
| `videos/searchAll` | Search content |
| `videos/getSeasonEpisodes` | Episodes for a season |
| `videos/getSeasons` | Season list for a series |
| `videos/getRelatedVideos` | Related content |
| `videos/getStaffInfo` | Cast & crew |
| `videos/getIntroSkipping` | Skip intro timings |
| `categories/getCategories` | Category list |
| `franchises/getFranchises` | Franchise/collection list |
| `userLists/getWatchLater` | User's watch later list |
| `userSettings/getSettings` | User preferences |
| `notifications/getNotifications` | Push notifications |
| `qrLogin/generateCode` | QR login code |

## Building for Tizen

1. Install **Tizen Studio** from developer.samsung.com/tizen
2. Import this project as a **Tizen Web Application**
3. Connect your Samsung TV (Developer Mode → IP)
4. Run/Debug directly on TV or package as `.wgt`

## HLS.js (Optional)

For better HLS support, include HLS.js before `app.js`:
```html
<script src="https://cdn.jsdelivr.net/npm/hls.js@latest/dist/hls.min.js"></script>
```
Or bundle it locally in the `js/` folder.
