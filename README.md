# BT3 Modder 0.3

**BT3 Web Modder** is a TurboWarp custom extension for exploring and modifying *Dragon Ball Z: Budokai Tenkaichi 3* (PS2/Wii) archives and textures.

## Edition

- **BT3 Web Modder 0.3** (`BT3-Web-Modder.js`): unsandboxed custom extension for TurboWarp.
- **Desktop edition:** Windows and Linux are the target PC platforms. Native desktop builds are not included in this repository yet.

## Features

- **AFS / PAK / AFL:** load, browse, search, inspect, and extract archive entries, including nested archives.
- **Single-entry replacement:** replace one selected archive entry at a time. For PAK files, the rebuild updates the selected entry and its required offsets while preserving the other entries' data.
- **CHARA parameters:** double-click `common_character_info.dat` in a supported PAK to open the parameter editor; save the edited data back as that single PAK entry.
- **QRS textures:** inspect and decode 4-bit and 8-bit texture records, preview textures, and export PNG files.
- **BPE / ISO / VIF tools:** includes the relevant archive, ISO, compression, and model-stream inspection tools exposed by the extension.
- **Indexes and exports:** export archive listings to TXT/CSV and archive contents to ZIP.

## Installation

1. Open [TurboWarp](https://turbowarp.org/).
2. Enable **Unsandboxed** extensions.
3. Choose **Add Extension → Custom Extension → Text**.
4. Paste the contents of [BT3-Web-Modder.js](BT3-Web-Modder.js).

See the [Installation Guide](Install-guide.md) for additional details.

## Documentation

- [Getting Started](docs/01-getting-started.md)
- [Blocks Reference](docs/02-blocks-reference.md)
- [Texture Modding Tutorial](docs/03-texture-modding-tutorial.md)
- [Technical Specs and Architecture](docs/04-technical-specs-and-architecture.md)

## PC builds

The planned desktop packages are **Windows** and **Linux** only; macOS is not a target. The repository currently contains the TurboWarp JavaScript extension and its documentation, but not a native desktop application project or packaging configuration. Therefore Windows/Linux installers cannot yet be built from this repository. Desktop build assets will be published here when the native application source and build setup are added.

## Known limitations

- QRS 4-bit/8-bit decoding and palette association are format-sensitive; verify exported textures before using them in a mod.
- Some texture re-import paths remain experimental.
- The extension requires TurboWarp's unsandboxed extension mode.

## Credits and license

- Thanks to **KkTeam** (`KkTeamQrsExplorer`) for reverse-engineering work on QRS textures and PS2 GS swizzling.
- Thanks to **[z3xox](https://github.com/z3xox)** and the [BT3-Decompiled](https://github.com/z3xox/BT3-Decompiled) / [Tenkaichi3Decomp](https://github.com/z3xox/Tenkaichi3Decomp) projects for their decompilation work.

Licensed under **GPL-3.0**. See [LICENSE](LICENSE).

## Testing & Feedback Wanted (v0.3)

I am looking for real-world test reports from BT3 modders! If you try this tool on your PS2/Wii ISO, `.PAK` archives, `common_character_info.dat`, or QRS textures, please **open an Issue** (or reply on Discord/Reddit) letting me know:

- **What worked** (e.g., *"Edited Goku's stats in PAK X and rebuilt ISO — booted fine on PCSX2"*).
- **What broke** (e.g., *"Replacing entry #4 in character.pak corrupted the archive"* or *"Texture X decoded with wrong colors"*).

> ### 💬 Testing & Feedback Wanted (v0.3)
> Have you tested **BT3 Web Modder 0.3** on your PS2/Wii ISO, `.PAK` archives, or character parameters? 
> Please share a quick report (*"this worked"* or *"this broke"*) in the **[v0.3 Test Reports Discussion](https://github.com/CommunistGoku5317/PSRET-turbowarp-tenkaichi-3-modding-tool/discussions/1)** or open an **[Issue](https://github.com/CommunistGoku5317/PSRET-turbowarp-tenkaichi-3-modding-tool/issues)**!
