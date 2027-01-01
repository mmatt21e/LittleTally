# Little Tally

[**Open Little Tally**](https://mmatt21e.github.io/LittleTally/) · [Try the demo](https://mmatt21e.github.io/LittleTally/?demo)

Count deliveries and bring over totals from another counter, even when all you have is a number. The app stores totals on your device and works offline after the first online visit.

## Downloadable previews

[Open the blank tracker](preview/LittleTally.html) in Chrome or [open the interactive mockup](preview/Mockup.html) to explore two fictional workplaces and three years of sample counts. The files run locally. Keep the tracker at the same file path and export counts regularly. Moving or renaming it can make saved counts inaccessible. The hosted app has separate storage and supports installation and automatic updates.

| Tally | History | Badges | Workplaces |
| --- | --- | --- | --- |
| ![December tally with Add multiples](preview/Tally.png) | ![Delivery history by workplace, year and month](preview/History.png) | ![Milestone badges](preview/Badges.png) | ![Workplaces with all-time counts](preview/Workplaces.png) |

## Screen layout

Little Tally adapts to the visible Chrome window when you resize it or rotate your phone. On shorter landscape screens, the totals and entry buttons sit side by side. History and Workplaces show complete rows with **Previous** and **Next** when needed. History totals include all matching rows across pages.

## Full screen and closing

- Tap the **four corners** beside Settings to enter full screen. Tap the inward corners to leave it. This control appears when the browser supports [full-screen requests](https://developer.mozilla.org/en-US/docs/Web/API/Element/requestFullscreen).
- Tap the **×** at the far right and confirm **Close app**. You can cancel without changing your tally. If the [browser keeps the window open](https://developer.mozilla.org/en-US/docs/Web/API/Window/close), Little Tally hides the counts behind a paused screen. Close the tab or use the phone’s app switcher. **Resume Little Tally** returns you to the same screen.
- The installed app requests [full-screen display](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Manifest/Reference/display) when launched from its icon. The browser may use a standalone window or show system controls.

## Bring over totals

Choose **Import totals** on the start screen, in **History** or in **Settings**. You can start without a workplace. Use **Review totals** to check the grand total before saving.

- **Enter manually** accepts a year and total. Use **Add another year** to enter several years together. Open **Optional details** for a month, workplace nickname, girls or boys. Leave the total blank to add up the girls and boys. Any amount above the known breakdown stays unspecified.
- **Lifetime total & workplaces** lets you enter an overall total including the years above and any saved counts. Little Tally records only the difference under **Year unknown**. You can also leave the yearly row empty and enter just a lifetime total.
- **Workplace breakdown** is for babies already counted in the totals above. For example, if your lifetime total is 100 and the known years cover 75, the app saves 25 with no year. Workplace subtotals of 60 and 40 still leave the grand total at 100. Choose a workplace and **All years** and **All months** in History to edit its subtotal.
- **CSV file** accepts a Little Tally export or a UTF-8 CSV up to 1 MiB. Download the template or start with these two columns.

```csv
Year,Total
2023,80
2024,95
```

You can add **Month**, **Workplace** (or **Location**), **Girls** and **Boys**. Leave missing cells blank. A month needs a year. A blank year and month indicate an undated count. To include a separate breakdown of the same babies by workplace, add a **Workplace subtotal** column. Fill only **Workplace** and **Workplace subtotal** on each breakdown row. Keep names and patient details out of the file.

Review any overlap warning carefully. Counts on separate rows are added together. Include each baby only once, even if the old app tracked both yearly and lifetime counts. The importer skips identical saved rows and stops if different counts exist for the same year, month and workplace. Edit those entries in History. An import saves all changes together.

Year-only entries count toward that year and the grand total. They earn no monthly badge. Workplace subtotals appear in all-time workplace totals and workplace badges. Specific months and years show only entries linked to those dates. The first workplace becomes active if you had none. Check the selected workplace before you start counting.

## Count deliveries

1. Add a workplace using its name or a nickname. Verify the workplace at the top before tapping.
2. Tap **Add girl** or **Add boy** once per baby. For a multiple birth, tap **Add multiples**, select **Twins**, **Triplets** or **Quadruplets**, then choose the number of girls and boys. For example, **2 girls + 1 boy** adds three babies and one triplet set. The phone’s calendar determines the month.
3. **Undo** reverses the most recent addition in this session, including the whole set. **Edit** replaces the month’s totals for that workplace. If the babies are already counted, expand the appropriate group and enter the number of sets. Leave the baby totals unchanged. The combined sets must fit within the girls’ and boys’ totals.
4. On Tally, **This year** shows the selected workplace’s yearly counts. If any counts this year lack a workplace, the row switches to **All workplaces**. **Grand total** includes all counts, including babies without a recorded year, workplace or breakdown. Tap either row to open its breakdown in **History**. Changing History filters leaves the active tally workplace unchanged.
5. In **History**, tap the set count next to **Share** to see a breakdown for the selected workplace and period. Choose **Import totals → Enter monthly counts and sets** to fill in earlier months. Tap a saved entry to correct it.

## Delete a record or workplace

- In **History**, tap the saved entry and choose **Delete record**. Review the saved period, workplace and change to the grand total. Setting every count and multiple birth set to zero also opens this confirmation.
- If deleting an entry would leave too many babies in your separate workplace breakdown, enter how many to subtract from each workplace. Confirm when the amounts add up to the required reduction. The app saves both changes together.
- To remove just a workplace subtotal, choose that workplace, **All years** and **All months** in **History**. Tap its subtotal and choose **Delete subtotal**. The grand total stays the same.
- In **Workplaces**, tap the pencil beside the name and choose **Delete workplace**. **Keep records** is selected by default. Entries move to History without a workplace and combine with any unlinked entry for the same period. You can instead select the option to delete the linked records too. Removing a workplace always removes its separate subtotal. The babies it describes stay in History.

**Cancel** returns to the editor. Tally’s **Undo** only reverses recent additions. It cannot restore a deletion. If you use Drive backup, changes are included in the next backup and older versions may still contain the deleted information. Previously downloaded CSV files stay unchanged.

## Badges and sharing

Open **Badges** to explore 54 labor and delivery nurse stickers. A check mark means earned. Tap a locked badge to see its name and progress. [View the complete sticker collection](preview/BadgeCollection.png).

When **Add girl**, **Add boy** or **Add multiples** earns a badge, its sticker appears briefly in place of the stork. You can keep counting. If one delivery earns several badges, you’ll see one sticker and the number earned. The sticker appears without animation when your device uses reduced motion. [Watch a sample celebration](preview/BadgeCelebration.gif).

Opening a saved tally, editing counts, entering past totals in **History** and restoring a backup all update badge progress silently.

| Collection | Milestone targets |
| --- | --- |
| Babies | 1, 10, 25, 50, 100, 250, 500, 1,000, 2,500 |
| Twins | 1, 5, 10, 25, 50, 100, 150, 200, 250 pairs |
| Triplets | 1, 2, 3, 5, 10, 15, 20, 25, 50 sets |
| Quadruplets | 1, 2, 3, 4, 5, 6, 8, 10, 15 sets |
| Months | 1, 3, 6, 12, 24, 36, 60, 120, 240 active months |
| Workplaces | 1, 2, 3, 4, 5, 7, 10, 15, 20 workplaces with recorded babies |

Each calendar month with at least one baby counts once across workplaces. Months can be nonconsecutive. Empty workplaces don’t count. Badges reflect current counts, including past entries, corrections, undo and restored history.

Tap an earned badge and choose **Card** or **Sticker**. **Save sticker** creates a transparent 1080 × 1080 PNG with the illustration, saying and milestone. The checkerboard shows which parts will be transparent. Badge images leave out workplace names and dates.

**Share stats** shows all-time numbers. For a specific workplace, year or month, set the filters in **History** and tap **Share**. Choose a total, a breakdown, girls, boys, twin pairs, triplet sets or quadruplet sets. The preview omits workplace names. Consider whether small counts and time periods could identify anyone, especially for rare deliveries.

Use **Share** on supported devices, **Save image** for a square PNG, or **Copy text**. The app never posts automatically. Demo cards are labeled. CSV exports include workplace names and the breakdown of all multiples and should stay private.

## Keep your data

Aggregate counts, workplace labels and the selected workplace are saved locally. Use nicknames if preferred. Leave out patient names, dates of birth and other identifying details. Counting works without an account.

### Optional Google Drive backup

The updated web app reads earlier backups. Backups with missing dates, missing workplaces, unspecified counts or separate workplace subtotals use format 4. On other devices, open **Settings → Check for updates** before restoring them.

1. In the hosted web app, select **Settings → Connect Google Drive**. Choose a personal account and approve access to Little Tally’s hidden application folder. If the browser blocks the sign-in window, allow it and tap Connect again. The downloadable files and sample counts stay offline.
2. Edits save locally immediately. After five seconds without another change, Little Tally backs up the current tally while open, online and authorized. Check the small badge on Settings or open Settings for the last confirmed backup. **Back up now** checks immediately. Unchanged data does not use another version.
3. The latest ten versions are kept in your Drive. If offline, continue counting. Return online with the app open to retry. Closing the app can interrupt a transfer. After a reload, fresh launch or expired authorization, tap **Reconnect Google Drive** to resume. Access tokens are kept in memory only.
4. On a replacement phone, install the web app, open it from its home screen icon and connect the same account. Select **Review backups** or **Backup history**. Check the totals and active workplace before confirming replacement. If the old local tally had counts or workplaces, **Undo last restore** can recover it while the local copy remains available.
5. Devices do not merge totals. If the Drive copy has changed elsewhere, choose a backup or explicitly keep the current device’s tally. Use **Disconnect** to stop backups on this device. [Web privacy and removal instructions](https://mmatt21e.github.io/LittleTally/web-privacy.html).

Use **Settings → Download counts (CSV)** regularly and before changing phones, browsers or site addresses. Clearing browser storage can erase counts. CSV files can be read in a spreadsheet. To transfer counts, use **Import totals → CSV file**. CSV files omit empty workplaces and the active selection. Keep personal exports outside the public repository.

## Install and update

Open [Little Tally](https://mmatt21e.github.io/LittleTally/) on a phone and confirm **Install app** or **Add to Home Screen** in the browser. Open the installed app online once before relying on offline access. The browser controls the [installation prompt](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps/Guides/Making_PWAs_installable).

Open **Settings** to compare **Running** with **Available**. The web app checks automatically when opened or brought to the foreground online. **Check for updates** checks the published release again. Once a download is ready, tap **Restart to update**. Settings reopens and confirms the version. Other tabs keep their work and load the new release on refresh.

If the older Settings screen has no version numbers, check for updates, wait for the download and reopen Little Tally. Keep your browser data intact. Offline, you can restart into an update that already downloaded. Otherwise the available version is unknown until you reconnect.

The Pages build uses the deployment workflow run number for the last part of the version. Local builds use the package version unless you set `TALLY_VERSION`. The cache also includes a fingerprint of the release files.

## Run locally

Use Node.js 24, npm and Google Chrome. From this folder run the following commands.

```sh
npm ci
npm run build
npm test
npm start
```

Open [the local app](http://127.0.0.1:4397/LittleTally/) or [the local demo](http://127.0.0.1:4397/LittleTally/?demo). Run `npm run test:layout` to verify the standalone preview across Chrome window sizes. Run `npm run preview` to rebuild the standalone mockup and capture the four screens in Chrome. Edit the files in `site/` and the service worker in `worker.js`. The build produces the deployable `dist/` directory.

## GitHub Pages

The web OAuth client uses the exact JavaScript origin `https://mmatt21e.github.io` and only the `drive.appdata` scope. The web client ID in `site/drive-api.js` is public. Never put a client secret or access token in this repository. Other origins need their own authorized OAuth configuration. The Chrome test suite simulates Drive and Google authorization locally using fictional data.

The [public repository](https://github.com/mmatt21e/LittleTally) uses GitHub Actions for deployment. The [Pages workflow](.github/workflows/pages.yml) builds and deploys on pushes to `main` and supports manual runs. Only the contents of `dist/` are deployed. See [GitHub’s custom workflow guide](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).

After each release, verify the [live app](https://mmatt21e.github.io/LittleTally/), offline relaunch and update behavior on the intended phones.

The bundled DM Sans and Fraunces fonts include their license notices in `site/fonts/`.
