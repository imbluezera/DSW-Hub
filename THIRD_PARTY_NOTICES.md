# Third-party notices

DSW Hub is MIT-licensed. Third-party packages keep their own licenses and copyrights. No paid assets, APIs, accounts, premium components or subscription services are required. Licenses below describe the installed versions pinned in package.json and package-lock.json.

## Adapted source

- [daltonmenezes/electron-app](https://github.com/daltonmenezes/electron-app), MIT, Copyright (c) 2022 – * Dalton Menezes. Adapted electron-vite process layout/configuration; simplified security boundary and removed release machinery, inspector/devtools extension and boilerplate screens. Full license: `licenses/electron-app-MIT.txt`.
- [satnaing/shadcn-admin](https://github.com/satnaing/shadcn-admin), MIT, Copyright (c) 2024 Sat Naing. Adapted Button, Input and Dialog components, and grouped-navigation structure reference. No administrative pages or auth flows. Full license: `licenses/shadcn-admin-MIT.txt`.
- [shadcn/ui](https://github.com/shadcn-ui/ui), MIT, Copyright (c) 2023 shadcn. Original UI primitives underlying the adapted components. Full license: `licenses/shadcn-ui-MIT.txt`.

## Direct dependencies

| Package | Version | License |
|---|---|---|
| react | 19.3.1 | MIT |
| react-dom | 19.3.1 | MIT |
| react-router-dom | 7.18.7 | MIT |
| lucide-react | 1.87.0 | ISC |
| zod | 4.6.7 | MIT |
| @radix-ui/react-dialog | 1.3.1 | MIT |
| @radix-ui/react-slot | 1.5.0 | MIT |
| class-variance-authority | 0.7.1 | Apache-2.0 |
| clsx | 2.1.1 | MIT |
| tailwind-merge | 3.7.3 | MIT |
| @fontsource/barlow-condensed | 5.3.0 | OFL-1.1 |
| @fontsource/inter | 5.3.0 | OFL-1.1 |
| @fontsource/ibm-plex-mono | 5.3.0 | OFL-1.1 |
| @fontsource/noto-sans-jp | 5.3.1 | OFL-1.1 |
| electron | 45.6.0 | MIT |
| electron-vite | 6.0.0 | MIT |
| electron-builder | 26.18.0 | MIT |
| vite | 8.4.1 | MIT |
| @vitejs/plugin-react | 6.3.1 | MIT |
| tailwindcss | 4.3.5 | MIT |
| @tailwindcss/vite | 4.3.5 | MIT |
| typescript | 7.0.2 | Apache-2.0 |
| @types/node | 26.6.11 | MIT |
| @types/react | 19.3.3 | MIT |
| @types/react-dom | 19.3.0 | MIT |
| @biomejs/biome | 2.6.10 | MIT OR Apache-2.0 |
| vitest | 5.1.2 | MIT |
| @playwright/test | 1.65.2 | Apache-2.0 |

## Phase 02 additions

| Package | Version | Licensing / retained notices |
|---|---|---|
| monaco-editor | 0.58.0 | MIT; original Microsoft LICENSE and ThirdPartyNotices.txt retained |
| @monaco-editor/react | 4.7.0 | MIT |
| serialport | 13.0.0 | MIT; native bindings retain their own notices |
| node-hid | 3.4.0 | Package metadata declares MIT OR X11; included LICENSE-bsd.txt is retained, along with the original hidapi license choices. This project uses the permissive BSD terms for hidapi. |
| usb | 3.3.1 | MIT; this release is the node-usb-rs/nusb implementation, not the older libusb-based v2 API |
| @serialport/binding-mock | 10.2.2 | MIT; development tests only, never shown as real hardware |

Monaco's Codicons font/icons are attributed to Microsoft and their original contributors. Preserve the upstream font/icon license and editor notices when redistributing, including CC-BY-4.0 material identified upstream. Lucide remains the application icon system; Codicons are used only inside Monaco.

Arduino CLI is a separately executed GPL-3.0 tool, not bundled in the Hub executable. Its license is preserved in licenses/external-tools/ for reference. The validation copy and downloaded AVR toolchain live in ignored .workshop-validation/; they are not packaged or relicensed under MIT. See docs/TOOLCHAIN_MANAGER.md for sources and redistribution obligations. No additional external toolchain, firmware or compiler executable is incorporated into the application distribution.

## Full inventory and fonts

`licenses/DEPENDENCIES.md` includes transitive installed dependencies. Available LICENSE, COPYING, OFL and NOTICE files are preserved under `licenses/packages/`. Packages that omit a standalone notice in the npm distribution are explicitly marked; consult their published repository and package metadata. Electron's distribution includes its MIT license and Chromium third-party notices; preserve them when packaging.

Fontsource packages bundle Barlow Condensed, Inter, IBM Plex Mono and Noto Sans JP under SIL Open Font License 1.1 (OFL-1.1). Fonts are bundled locally with their original font names and license files, not sold separately or modified. The npm package licensing and font licensing may be described separately in each font's metadata; the included OFL files govern the fonts.

All SVG artwork in `Artwork.tsx` was created for this application and is provided under the project's MIT license. It depicts generic concepts, without automotive logos, third-party photos or copied reference images.
