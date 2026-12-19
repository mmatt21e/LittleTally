# Little Tally

[**Open Little Tally**](https://mmatt21e.github.io/LittleTally/) · [Try the demo](https://mmatt21e.github.io/LittleTally/?demo)

Count deliveries by workplace, year and month. The app stores totals on your device and works offline after the first online visit.

## Downloadable previews

[Open the blank tracker](preview/LittleTally.html) in Chrome or [open the interactive mockup](preview/Mockup.html) to explore two fictional workplaces and three years of sample counts. The files run locally. Keep the tracker at the same file path and export counts regularly. Moving or renaming it can make saved counts inaccessible. The hosted app has separate storage and supports installation and automatic updates.

| Tally | History | Workplaces |
| --- | --- | --- |
| ![December tally with buttons for adding a girl or a boy](preview/Tally.png) | ![Delivery history by workplace, year and month](preview/History.png) | ![Workplaces with all-time counts](preview/Workplaces.png) |

## Screen layout

Little Tally adapts to the visible Chrome window when you resize it or rotate your phone. On shorter landscape screens, the totals and entry buttons sit side by side. History and Workplaces show complete rows with **Previous** and **Next** when needed. History totals include all matching rows across pages.

## Full screen and closing

- Tap the **four corners** beside Settings to enter full screen. Tap the inward corners to leave it. This control appears when the browser supports [full-screen requests](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).
- Tap the **×** at the far right and confirm **Close app**. You can cancel without changing your tally. If the [browser keeps the window open](https://developer.mozilla.org/en-US/docs/Web/API/Window/close), Little Tally hides the counts behind a paused screen. Close the tab or use the phone’s app switcher. **Resume Little Tally** returns you to the same screen.
- The installed app requests [full-screen display](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display) when launched from its icon. The browser may use a standalone window or show system controls.

## Count deliveries

1. Add a workplace using its name or a nickname. Verify the workplace at the top before tapping.
2. Tap **Add girl** or **Add boy** once per baby. For multiples, count each baby separately. The phone’s local calendar determines the month.
3. Use **Undo last** to reverse the most recent tap in this session, even after switching workplaces. **Edit counts** replaces the selected month’s totals for that workplace.
4. On Tally, **This year** shows the selected workplace’s yearly counts. **Grand total** includes every workplace and every year, with separate counts for girls and boys. Tap either row to open its breakdown in **History**. Changing History filters leaves the active tally workplace unchanged.
5. Choose **Enter counts** in History to fill in earlier months. Tap a saved month to correct it. Setting both counts to zero removes the row.

## Keep your data

Aggregate counts, workplace labels and the selected workplace are saved locally. Use nicknames if preferred. Leave out patient names, dates of birth and other identifying details. Counting works without an account.

### Optional Google Drive backup

1. In the hosted web app, select **Settings → Connect Google Drive**. Choose a personal account and approve access to Little Tally’s hidden application folder. If the browser blocks the sign-in window, allow it and tap Connect again. The downloadable files and sample counts stay offline.
2. Edits save locally immediately. After five seconds without another change, Little Tally backs up the current tally while open, online and authorized. Check the small badge on Settings or open Settings for the last confirmed backup. **Back up now** checks immediately. Unchanged data does not use another version.
3. The latest ten versions are kept in your Drive. If offline, continue counting. Return online with the app open to retry. Closing the app can interrupt a transfer. After a reload, fresh launch or expired authorization, tap **Reconnect Google Drive** to resume. Access tokens are kept in memory only.
4. On a replacement phone, install the web app, open it from its home screen icon and connect the same account. Select **Review backups** or **Backup history**. Check the totals and active workplace before confirming replacement. If the old local tally had workplaces, **Undo last restore** can recover it while the local copy remains available.
5. Devices do not merge totals. If the Drive copy has changed elsewhere, choose a backup or explicitly keep the current device’s tally. Use **Disconnect** to stop backups on this device. [Web privacy and removal instructions](https://mmatt21e.github.io/LittleTally/web-privacy.html).

Use **Settings → Download counts (CSV)** regularly and before changing phones, browsers or site addresses. Clearing browser storage can erase counts. CSV files can be read in a spreadsheet. Re-enter totals through History to transfer them. Keep personal exports outside the public repository.

## Install and update

Open [Little Tally](https://mmatt21e.github.io/LittleTally/) on a phone and confirm **Install app** or **Add to Home Screen** in the browser. Open the installed app online once before relying on offline access. The browser controls the [installation prompt](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

A new build changes the service worker version when the assets change. The app checks for updates when opened or brought to the foreground online. The new version downloads automatically and takes over after the old app windows and tabs close. See the [service worker lifecycle](https://web.dev/articles/service-worker-lifecycle).

## Run locally

Use Node.js 24, npm and Google Chrome. From this folder run the following commands.

```sh
npm ci
npm run build
npm test
npm start
```

Open [the local app](http://127.0.0.1:4397/LittleTally/) or [the local demo](http://127.0.0.1:4397/LittleTally/?demo). Run `npm run test:layout` to verify the standalone preview across Chrome window sizes. Run `npm run preview` to rebuild the standalone mockup and capture the three screens in Chrome. Edit the files in `site/` and the service worker in `worker.js`. The build produces the deployable `dist/` directory.

## GitHub Pages

The web OAuth client uses the exact JavaScript origin `https://mmatt21e.github.io` and only the `drive.appdata` scope. The web client ID in `site/drive-api.js` is public. Never put a client secret or access token in this repository. Other origins need their own authorized OAuth configuration. The Chrome test suite simulates Drive and Google authorization locally using fictional data.

The [public repository](https://github.com/mmatt21e/LittleTally) uses GitHub Actions for deployment. The [Pages workflow](.github/workflows/pages.yml) builds and deploys on pushes to `main` and supports manual runs. Only the contents of `dist/` are deployed. See [GitHub’s custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

After each release, verify the [live app](https://mmatt21e.github.io/LittleTally/), offline relaunch and update behavior on the intended phones.

The bundled DM Sans and Fraunces fonts include their license notices in `site/fonts/`.
