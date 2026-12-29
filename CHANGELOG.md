# Changelog

Versions follow semver: **major** for changes that break how the hub is used or stored, **minor** for new features, **patch** for fixes (while below 1.0, breaking changes bump the minor). Since 0.6.1 they are automatic (DECISIONS C123): pull request titles follow Conventional Commits (`feat: …`, `fix: …`), release-please keeps a release pull request with the next version and its notes, and merging it tags `vX.Y.Z` and publishes the GitHub release (pre-release below 1.0). 0.6.0 and 0.6.1 were versioned by hand (C120).

## [2.0.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.2.1...v2.0.0) (2026-12-29)


### Features

* **bills:** look back month by month, with a summary beside the papers ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7729174](https://github.com/Anuja-jayasinghe/personal-hub/commit/7729174e745c0df46c6283b04f89548d6a81f8d5))
* **bills:** match the approved drawings and save as Electricity does ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([35ffac4](https://github.com/Anuja-jayasinghe/personal-hub/commit/35ffac4195c2f085b9b62351949378a3195405dc))
* **bills:** one printed to-pay paper with Mark paid and Undo ([#337](https://github.com/Anuja-jayasinghe/personal-hub/issues/337)) ([c11fa7c](https://github.com/Anuja-jayasinghe/personal-hub/commit/c11fa7cd8f10f97293d2902c44646d86fa592a1a))
* **bills:** print details, totals and ruled paper on the invoice ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([98e1cc9](https://github.com/Anuja-jayasinghe/personal-hub/commit/98e1cc9ce4511dcd9e162c220c1e761b841a32b9))
* **bills:** printed to-pay paper with Mark paid and Undo ([fe20ac6](https://github.com/Anuja-jayasinghe/personal-hub/commit/fe20ac6338d3287a5a7ccbf5ef724c1ec6ace711))
* **bills:** slips, archive, hold to delete, every month and printer motion ([d087c77](https://github.com/Anuja-jayasinghe/personal-hub/commit/d087c771f8efc24c25c7346030e4a158a0807695))
* **bills:** slips, archive, hold to delete, every month and printer motion ([#339](https://github.com/Anuja-jayasinghe/personal-hub/issues/339)) ([5ae8db9](https://github.com/Anuja-jayasinghe/personal-hub/commit/5ae8db9993a0fa164af1f1c48b6473e620ced221))
* **bills:** stamp the invoice ALL PAID when nothing is owed ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7ed6634](https://github.com/Anuja-jayasinghe/personal-hub/commit/7ed663433266557357de894d1834297da0e4bcb7))
* **cheques:** drawn cheque leaves, a page per cheque with Undo, add and edit ([67e6bb8](https://github.com/Anuja-jayasinghe/personal-hub/commit/67e6bb8719fc472e411b023fdd9c5a05e69ef345))
* **cheques:** drawn cheque leaves, a page per cheque with Undo, add and edit ([#351](https://github.com/Anuja-jayasinghe/personal-hub/issues/351)) ([48f625b](https://github.com/Anuja-jayasinghe/personal-hub/commit/48f625b0448ead8e44a9f9a1c9dd6ad2e2103a2b))
* **cheques:** every move asks first ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([fe5fd55](https://github.com/Anuja-jayasinghe/personal-hub/commit/fe5fd552513114671e672baf2282e7e5067ccbaa))
* **cheques:** the pages fill a large screen and move as drawn ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([10ee13a](https://github.com/Anuja-jayasinghe/personal-hub/commit/10ee13a55a78284c282cafe8772f3611584160ce))
* **cheques:** three across on a large screen, Add and Edit grow out of their button ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([550f79a](https://github.com/Anuja-jayasinghe/personal-hub/commit/550f79af5be3251c58f8c87d9448a571d6f86764))
* **design:** the redesigned hub, corrected page by page before the release ([bb6f541](https://github.com/Anuja-jayasinghe/personal-hub/commit/bb6f54105e1db93edbd864d2a3d56490d5490c4b))
* **electricity:** a reading can only be saved after something was changed ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([4adccb2](https://github.com/Anuja-jayasinghe/personal-hub/commit/4adccb246c433314e7a1306c486d7ea412d75cc0))
* **electricity:** changing a reading always shows both meters, and fills in a missing one ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([c19580c](https://github.com/Anuja-jayasinghe/personal-hub/commit/c19580ca348181d2b90c816d47636a61d462336b))
* **electricity:** changing a reading drops Meter replaced and Save fills green ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([c151548](https://github.com/Anuja-jayasinghe/personal-hub/commit/c1515482e5b103f97df69bec5a807484e91ae5f1))
* **electricity:** history by bill month, edit and delete with Undo ([8549fbb](https://github.com/Anuja-jayasinghe/personal-hub/commit/8549fbbf29ce2dc50667af3e7069cdc8b75e8691))
* **electricity:** history by bill month, edit and delete with Undo ([#335](https://github.com/Anuja-jayasinghe/personal-hub/issues/335)) ([82d3341](https://github.com/Anuja-jayasinghe/personal-hub/commit/82d33414bb6a0cda9297516752dc40380b329cd8))
* **electricity:** Meter replaced is gone altogether, and the reading form loses its breadcrumb ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([1784cc5](https://github.com/Anuja-jayasinghe/personal-hub/commit/1784cc5f2917a8935f7e215e0a99c9f1f9bfe1d2))
* **electricity:** pointing at the cycle chart shows a ring and a bubble at the reading ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([78a0990](https://github.com/Anuja-jayasinghe/personal-hub/commit/78a0990ad76668490e287f3cd7d7126e8d0a2d5a))
* **electricity:** Read the meters is larger on a computer ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([9c14dba](https://github.com/Anuja-jayasinghe/personal-hub/commit/9c14dba1a1d7fbda44ab42f89ab29fe86c45b526))
* **electricity:** readings and the live meter are everyone's ([8550173](https://github.com/Anuja-jayasinghe/personal-hub/commit/85501737a03174878b7a2b19a41c671f33d7f82d))
* **electricity:** readings and the live meter are everyone's ([#329](https://github.com/Anuja-jayasinghe/personal-hub/issues/329)) ([7cde677](https://github.com/Anuja-jayasinghe/personal-hub/commit/7cde677244bd8fde55972ce16412e652404132aa))
* **electricity:** readings are typed by hand, Save fills green, and the meters keep their places ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([e1cd20f](https://github.com/Anuja-jayasinghe/personal-hub/commit/e1cd20fc679bb35350230dfce2f671d648f80178))
* **electricity:** the charts grow into place when they come into view ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([cdaa6e2](https://github.com/Anuja-jayasinghe/personal-hub/commit/cdaa6e246967313fbc42ff551a55c7609fdd97f4))
* **electricity:** one reading is enough, the other meter takes its last one ([#384](https://github.com/Anuja-jayasinghe/personal-hub/issues/384))
* **electricity:** only the last three digits of a reading are typed ([#384](https://github.com/Anuja-jayasinghe/personal-hub/issues/384))
* **electricity:** the charts show readings, units, meters and limits ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([2e53db1](https://github.com/Anuja-jayasinghe/personal-hub/commit/2e53db11dd62f4f51580d757aad18a218bb12628))
* **electricity:** the drawn meter replaces the dial ([5282b6d](https://github.com/Anuja-jayasinghe/personal-hub/commit/5282b6d84d797912f7e3dabb3fe430fca58e6f6c))
* **electricity:** the drawn meter replaces the dial ([#331](https://github.com/Anuja-jayasinghe/personal-hub/issues/331)) ([58c084a](https://github.com/Anuja-jayasinghe/personal-hub/commit/58c084a59a329f0e60114c25e0acaeb45bebec7c))
* **electricity:** the form for changing a reading grows from its row ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([6cb7c35](https://github.com/Anuja-jayasinghe/personal-hub/commit/6cb7c3562592dea2a3eb5458370befc1a903118e))
* **electricity:** the meters count up when the hub is opened or fully refreshed ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([0276db5](https://github.com/Anuja-jayasinghe/personal-hub/commit/0276db56a9fc02d94e92e3fa4dbe1cc520046253))
* **electricity:** the reading flow ([8385c0d](https://github.com/Anuja-jayasinghe/personal-hub/commit/8385c0d745112af1100f81e9a49a19c38953c471))
* **electricity:** the reading form shows each meter's last reading in its box, as drawn ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([9a4ab11](https://github.com/Anuja-jayasinghe/personal-hub/commit/9a4ab115f47bf100abbd63cebcac16cfd85843c4))
* **electricity:** the readings scroll inside their card ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7d15c7d](https://github.com/Anuja-jayasinghe/personal-hub/commit/7d15c7dfc0576fe9df25f2b3a8df5daf47d129f0))
* **electricity:** whole-unit readings, unusual-rise check and which meter is live ([#333](https://github.com/Anuja-jayasinghe/personal-hub/issues/333)) ([dc4c98f](https://github.com/Anuja-jayasinghe/personal-hub/commit/dc4c98ff592824391ebf7cd2306ef1f9d816ff10))
* **emails:** one branded frame for all five emails ([#354](https://github.com/Anuja-jayasinghe/personal-hub/issues/354)) ([023375e](https://github.com/Anuja-jayasinghe/personal-hub/commit/023375ef68afc60843699abb1f37692e5c19a9d1))
* **emails:** redesign the five emails in one branded frame ([7eda151](https://github.com/Anuja-jayasinghe/personal-hub/commit/7eda151021e077222a84583d65fd214e1a110bcc))
* **home:** the redesigned Home with the next-30-days line and drawn tiles ([#366](https://github.com/Anuja-jayasinghe/personal-hub/issues/366)) ([d945f6a](https://github.com/Anuja-jayasinghe/personal-hub/commit/d945f6a8e84ed16195486a77ffdf551dfb2b3ec8))
* **home:** the redesigned Home, with the next-30-days line, drawn tiles and each person's choice ([50bc272](https://github.com/Anuja-jayasinghe/personal-hub/commit/50bc272d72eb3cfccb2ce83ab4b8ddd0663828e8))
* **home:** two meters on slack cables and everything else on a turntable ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7955dcc](https://github.com/Anuja-jayasinghe/personal-hub/commit/7955dcc9f3aba10affdd78022d5d5e4d8c84876b))
* **notifications:** a card under the bell instead of two pages ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([78b92dc](https://github.com/Anuja-jayasinghe/personal-hub/commit/78b92dc706214648858892a37ce52670a1b36208))
* **people:** everyone has one of the hub's own characters, picked in the account menu ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([e13a99b](https://github.com/Anuja-jayasinghe/personal-hub/commit/e13a99b08bfc905ed7fe0586c67ea4088575feef))
* **redesign:** new Reminders, Notifications, Settings and More; remove Tasks and Notes ([16f524c](https://github.com/Anuja-jayasinghe/personal-hub/commit/16f524c01265a406e1b168696605885b6b019305))
* **redesign:** new Reminders, Notifications, Settings and More; Tasks and Notes removed ([#355](https://github.com/Anuja-jayasinghe/personal-hub/issues/355)) ([0ad707e](https://github.com/Anuja-jayasinghe/personal-hub/commit/0ad707ed56afe585320fc01bc020aef8ffa63823))
* release the redesigned hub ([#369](https://github.com/Anuja-jayasinghe/personal-hub/issues/369)) ([c25b3e5](https://github.com/Anuja-jayasinghe/personal-hub/commit/c25b3e539489bd7fb1427e4cc20ff0a9fd313415))
* **settings:** choose which tiles Home shows ([#365](https://github.com/Anuja-jayasinghe/personal-hub/issues/365)) ([4b3db1f](https://github.com/Anuja-jayasinghe/personal-hub/commit/4b3db1f4b47f21563070d6ecf397d7954e48ccff))
* **settings:** one choice for when a reminder shows ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([c67088f](https://github.com/Anuja-jayasinghe/personal-hub/commit/c67088ff1dbb761b95af95e0daaaadea40f36268))
* **settings:** shows what it changes, forms grow out of their button, cheques and warranties downloads ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([a96b623](https://github.com/Anuja-jayasinghe/personal-hub/commit/a96b623f80ff73a76b3548f122a7ef097bb9001a))
* **shell:** dates are picked in the hub's own calendar everywhere ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([3c8842b](https://github.com/Anuja-jayasinghe/personal-hub/commit/3c8842b5439109a47ee2832347850c94071106e3))
* **shell:** every list to pick from has the hub's own look ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([6466e1e](https://github.com/Anuja-jayasinghe/personal-hub/commit/6466e1ec7433c225e3564b18eaa58ad3dde104a5))
* **shell:** redesigned loader, 404, lost connection and app icon ([#353](https://github.com/Anuja-jayasinghe/personal-hub/issues/353)) ([d5b778c](https://github.com/Anuja-jayasinghe/personal-hub/commit/d5b778c8dad409ec4c231ef36809961725f3ca99))
* **shell:** Save is grey until it can save, and is the same in every form ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([ed5b90b](https://github.com/Anuja-jayasinghe/personal-hub/commit/ed5b90b123fe67552d843f14ba0dee8006ccaee5))
* **sign-in:** redesigned sign in, invite, refusal and demo pill ([#353](https://github.com/Anuja-jayasinghe/personal-hub/issues/353)) ([cbc6cac](https://github.com/Anuja-jayasinghe/personal-hub/commit/cbc6cac1f058b09e839e13a44494a9a3287577df))
* **ui:** black and grey, dark only ([95e6af7](https://github.com/Anuja-jayasinghe/personal-hub/commit/95e6af74f164ad05d2e812f0259011402556acd5))
* **ui:** black and grey, dark only ([#323](https://github.com/Anuja-jayasinghe/personal-hub/issues/323)) ([1a24793](https://github.com/Anuja-jayasinghe/personal-hub/commit/1a24793570ed86f519ec762830810a36f9694fbf))
* **ui:** finish the loader motion and slide done reminders away ([#359](https://github.com/Anuja-jayasinghe/personal-hub/issues/359)) ([72f74b5](https://github.com/Anuja-jayasinghe/personal-hub/commit/72f74b550c1aabc3614c5cbbba8c72e0017c5387))
* **ui:** finish the loader motion, slide done reminders away, keep the chosen cheques tab ([#359](https://github.com/Anuja-jayasinghe/personal-hub/issues/359)) ([f4dda68](https://github.com/Anuja-jayasinghe/personal-hub/commit/f4dda68900fa4934167533350b10351eceb938a2))
* **ui:** floating menus, own icons, profile bubble and moving logo ([76c8ee4](https://github.com/Anuja-jayasinghe/personal-hub/commit/76c8ee4ffa60f5485f8a24a15a489571851500a1))
* **ui:** floating menus, own icons, profile bubble and moving logo ([#325](https://github.com/Anuja-jayasinghe/personal-hub/issues/325)) ([cfa1c9e](https://github.com/Anuja-jayasinghe/personal-hub/commit/cfa1c9ec7bc544088f53d96d5e47525999ea9764))
* **ui:** redesign signing in, the loader, error pages and app icon ([#353](https://github.com/Anuja-jayasinghe/personal-hub/issues/353)) ([26f6408](https://github.com/Anuja-jayasinghe/personal-hub/commit/26f64084759cb9fa68c7328f9112526941a54eb4))
* **ui:** Settings stands at the bottom of the side menu on a computer ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([3d44ed5](https://github.com/Anuja-jayasinghe/personal-hub/commit/3d44ed5726f689b484cebdebcec2b46175c27b82))
* **ui:** sheets keep typed words, hold to delete, Undo pill, number fields ([4135e31](https://github.com/Anuja-jayasinghe/personal-hub/commit/4135e31f0ada377a800ad60ad577776d61872d32))
* **ui:** sheets keep typed words, hold to delete, Undo pill, number fields ([#327](https://github.com/Anuja-jayasinghe/personal-hub/issues/327)) ([71dd06c](https://github.com/Anuja-jayasinghe/personal-hub/commit/71dd06ce74857411ec993752c0346698600a3889))
* **ui:** the account menu is the same glass card as the bell's ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([9ca600c](https://github.com/Anuja-jayasinghe/personal-hub/commit/9ca600c11dec45bf84147fa5dd61f46baf38ce07))
* **ui:** the highlight of a row of tabs glides to the tab you pick ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([18757e0](https://github.com/Anuja-jayasinghe/personal-hub/commit/18757e0dc8cf8def87a2ae0598d8fd11d0a7724e))
* **vehicles:** a photo fills the right side and blends into the left ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([e1d99bd](https://github.com/Anuja-jayasinghe/personal-hub/commit/e1d99bdad88901a044dfd81bff887170157829af))
* **vehicles:** a photo is whole and melts into the top section ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([b5be42d](https://github.com/Anuja-jayasinghe/personal-hub/commit/b5be42d2e958af3977bf2459d35235969207b8a0))
* **vehicles:** a vehicle's page opens smoothly, its shapes become the words ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([9f02fc6](https://github.com/Anuja-jayasinghe/personal-hub/commit/9f02fc6402190904c974af3e98192f824d164467))
* **vehicles:** bigger tiles and a roomier vehicle page ([#373](https://github.com/Anuja-jayasinghe/personal-hub/issues/373)) ([96bb9bf](https://github.com/Anuja-jayasinghe/personal-hub/commit/96bb9bffab58f4842d69319a510af90012471d32))
* **vehicles:** due dates are green, orange or red at a glance ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([aad7e40](https://github.com/Anuja-jayasinghe/personal-hub/commit/aad7e406730093b615caa4f5ce5cb7173586f585))
* **vehicles:** forms grow from their button, own error messages ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([6d82bc3](https://github.com/Anuja-jayasinghe/personal-hub/commit/6d82bc35965039ad49e9cc85177f1749a7bef257))
* **vehicles:** new menus, hold to delete and Undo ([8504b4e](https://github.com/Anuja-jayasinghe/personal-hub/commit/8504b4ea7e9ea43062b548b5695ca75ddf1ebcba))
* **vehicles:** new menus, hold to delete and Undo ([#347](https://github.com/Anuja-jayasinghe/personal-hub/issues/347)) ([c333919](https://github.com/Anuja-jayasinghe/personal-hub/commit/c333919c01a4d7d85f1373fbe51b6e52b8a62d45))
* **vehicles:** paper tiles and a full-screen viewer ([7d39fde](https://github.com/Anuja-jayasinghe/personal-hub/commit/7d39fde38fb5d0cfdcfb0fdb411f919833769470))
* **vehicles:** paper tiles, rows by kind and a full-screen viewer ([#345](https://github.com/Anuja-jayasinghe/personal-hub/issues/345)) ([20999c7](https://github.com/Anuja-jayasinghe/personal-hub/commit/20999c7e690d5c98b20aefb454659529f4122cd8))
* **vehicles:** redesigned list and vehicle overview ([0336775](https://github.com/Anuja-jayasinghe/personal-hub/commit/0336775fcc59a8f339c083a92615fb4a49fa2b3e))
* **vehicles:** redesigned list and vehicle overview, grey and white ([#343](https://github.com/Anuja-jayasinghe/personal-hub/issues/343)) ([5fe83e3](https://github.com/Anuja-jayasinghe/personal-hub/commit/5fe83e356a87e4d803ace22d4f6f54fd11113e42))
* **vehicles:** seven or more vehicles fill a large screen ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7f61aac](https://github.com/Anuja-jayasinghe/personal-hub/commit/7f61aac6633b5921ced701772caf14a9eb643cfe))
* **vehicles:** the forms save with the green button ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([c09e17d](https://github.com/Anuja-jayasinghe/personal-hub/commit/c09e17d81d2389fce99129e1110567824996c845))
* **vehicles:** the list is two across, three when they fill two rows ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([0e4cc4a](https://github.com/Anuja-jayasinghe/personal-hub/commit/0e4cc4a685b0160050b80c3a3a620697e5bb5904))
* **vehicles:** the odometer form is the vehicle's own wheels ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([4a615e0](https://github.com/Anuja-jayasinghe/personal-hub/commit/4a615e011ffcb213cadeeb3b1e54a8b78c206ac2))
* **vehicles:** the Overview fits one screen on a computer ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([ab86739](https://github.com/Anuja-jayasinghe/personal-hub/commit/ab86739be7a05c5eb6726ed58ab2926691ed3a14))
* **vehicles:** the service types have the hub's own list and clearer names ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([ae760e8](https://github.com/Anuja-jayasinghe/personal-hub/commit/ae760e81cab47f8987f8d06503cfaa7d71482c1c))
* **warranties:** 49 drawings, picked from the item's name ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([4e6e30d](https://github.com/Anuja-jayasinghe/personal-hub/commit/4e6e30dfcc63410bafc8891e3d8b999c0c7c3950))
* **warranties:** Add and Edit grow out of their button, the pages fill a large screen and move as drawn ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([6491409](https://github.com/Anuja-jayasinghe/personal-hub/commit/649140933ee356772a57dcfa9ee944e815d9fef5))
* **warranties:** protective-film wall, item page and add or edit in place ([d60189f](https://github.com/Anuja-jayasinghe/personal-hub/commit/d60189f804d60db4ff91cb88f85ab526ee63a203))
* **warranties:** protective-film wall, item page and add or edit in place ([#349](https://github.com/Anuja-jayasinghe/personal-hub/issues/349)) ([0e2a927](https://github.com/Anuja-jayasinghe/personal-hub/commit/0e2a927e765c45a2a5fb585c023c86ab172885f7))


### Fixes

* **bills:** a large screen keeps the drawing's proportions ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([44b8d76](https://github.com/Anuja-jayasinghe/personal-hub/commit/44b8d765f2dff5f02f8d747b93c68f44d5f49a45))
* **bills:** change a paid electricity bill's reading from its slip ([deaedf1](https://github.com/Anuja-jayasinghe/personal-hub/commit/deaedf122e337e4a35d8e18e7a9e3e6c8dca330a))
* **bills:** change a paid electricity bill's reading from its slip ([#341](https://github.com/Anuja-jayasinghe/personal-hub/issues/341)) ([4dab014](https://github.com/Anuja-jayasinghe/personal-hub/commit/4dab014a0e3eeb0145888eaf7823c613dfdd4e9f))
* **bills:** finished one-offs stay finished, paid dates editable, live slip content, see-only access ([#339](https://github.com/Anuja-jayasinghe/personal-hub/issues/339)) ([19bf57b](https://github.com/Anuja-jayasinghe/personal-hub/commit/19bf57b6e894c46e686133bbd7880651377b10a2))
* **bills:** match the approved bills, settings and notifications boards ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([ec4a395](https://github.com/Anuja-jayasinghe/personal-hub/commit/ec4a3953b280db98037a36d43eb0f9b0ae129020))
* **bills:** pay only the date a line shows, meter names, same-page links ([#337](https://github.com/Anuja-jayasinghe/personal-hub/issues/337)) ([9dc08cc](https://github.com/Anuja-jayasinghe/personal-hub/commit/9dc08ccacf0affab79e63dde878f5fd746a37c83))
* **bills:** the month arrows show only their symbol, also when focused ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([2a00ad3](https://github.com/Anuja-jayasinghe/personal-hub/commit/2a00ad3283a332c11675caebd428b47b8b330227))
* **bills:** the phone receipt prints as one paper, paid months included ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([19b6b92](https://github.com/Anuja-jayasinghe/personal-hub/commit/19b6b929fc9533cf398e2b29c40e07e8eb3a4a9a))
* cheque amount spacing, a cheaper ring on Reminders, no early change to the menu mark, and a test that failed near midnight ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([c23a600](https://github.com/Anuja-jayasinghe/personal-hub/commit/c23a6004168228ea2dbec907408b62770a22543d))
* **cheques:** undo old records, keep photo sides, show where a deposit lands ([#351](https://github.com/Anuja-jayasinghe/personal-hub/issues/351)) ([5330793](https://github.com/Anuja-jayasinghe/personal-hub/commit/53307939d90aeea0a8cca3b6d728906121c547dd))
* **design:** bring text, spacing, Home, Reminders and the vehicle page back to the boards ([82472dd](https://github.com/Anuja-jayasinghe/personal-hub/commit/82472ddb25d23dcff4ab701d4c539efc9ba6c248))
* **design:** bring text, spacing, Home, Reminders and the vehicle page back to the boards ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([5d9ae06](https://github.com/Anuja-jayasinghe/personal-hub/commit/5d9ae066f7db689100c7420c57604832a4a18738))
* **design:** Electricity and Bills show their own loading screens at once ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([71f2463](https://github.com/Anuja-jayasinghe/personal-hub/commit/71f2463c47b1d5c9eec45119be73f932b9d3390f))
* **design:** empty pages, Home's loading screen and the signing-in screens match their boards ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([ab42fe3](https://github.com/Anuja-jayasinghe/personal-hub/commit/ab42fe301b0c89b6a49bbbdbd885cd8c8a365953))
* **design:** no highlight on the Home mark, only its animation ([652791f](https://github.com/Anuja-jayasinghe/personal-hub/commit/652791f363076647500751946502d477434ee538))
* **design:** no highlight on the Home mark, only its animation ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([469ea75](https://github.com/Anuja-jayasinghe/personal-hub/commit/469ea75854ac1fb18f308f136a9e12b87b678cb8))
* **design:** one picture on every screen, and an edge-light glass for the selected section ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([e710aa2](https://github.com/Anuja-jayasinghe/personal-hub/commit/e710aa27b4567dad96cefa16c8b250724b4d0a0d))
* **design:** the glass glides to Home and dissolves there, faster when switching quickly ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7632903](https://github.com/Anuja-jayasinghe/personal-hub/commit/763290349de68b814315b0a0477c8e9fd6de272a))
* **design:** the opening light walks again and every loading screen stands where its page does ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([c3fc284](https://github.com/Anuja-jayasinghe/personal-hub/commit/c3fc284eec816a96fca7c618f879e518d188cf1e))
* **design:** the opening mark stays until it flies, over Home's own frame ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([c00392b](https://github.com/Anuja-jayasinghe/personal-hub/commit/c00392b0bc39ce413968b45f1168ccb572922647))
* **electricity:** a phone opens on the live meter, whatever its place in the order ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([d97d401](https://github.com/Anuja-jayasinghe/personal-hub/commit/d97d401a81e06600bfc7b270af625e6a1b561a8a))
* **electricity:** after saving, the hub only asks which meter is live ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([ea5026d](https://github.com/Anuja-jayasinghe/personal-hub/commit/ea5026def6b4a6bfbedc430a3de1911ad9b61089))
* **electricity:** an ordinary refresh spins only the units used and the tenths ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([5017774](https://github.com/Anuja-jayasinghe/personal-hub/commit/5017774f5853f5786f3644efbe46436fa92104bb))
* **electricity:** bigger meters on the Electricity page ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([e6caddb](https://github.com/Anuja-jayasinghe/personal-hub/commit/e6caddbbbeb2317b46680923c5ff98b923823d25))
* **electricity:** count older decimal readings as whole units everywhere; ask the live meter only for today ([#333](https://github.com/Anuja-jayasinghe/personal-hub/issues/333)) ([d6a55fa](https://github.com/Anuja-jayasinghe/personal-hub/commit/d6a55fafaffab54bc9c2f9a37215a2d8956a4ba3))
* **electricity:** match the approved board ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([4cfecac](https://github.com/Anuja-jayasinghe/personal-hub/commit/4cfecacf51c82ac87567cada8413183ee4a42d6a))
* **electricity:** no warning bar for a meter that is resting ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([b2d79ff](https://github.com/Anuja-jayasinghe/personal-hub/commit/b2d79ffbe9782dc4db1de07d1b20ba56331b5e1f))
* **electricity:** same-day order, failed Undo, bill-to-bill periods and kept values ([ea0113b](https://github.com/Anuja-jayasinghe/personal-hub/commit/ea0113bd67ce9ef1a8ac91133c54710ce0d71818))
* **electricity:** the readings card starts level with the meters' squares ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7d4c720](https://github.com/Anuja-jayasinghe/personal-hub/commit/7d4c7209e6d19ae46bd9b1a025c8125b063d0f3d))
* **electricity:** the tenths wheel sits in a deep red frame, not after a dot ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([47ac7bd](https://github.com/Anuja-jayasinghe/personal-hub/commit/47ac7bd887c7e0786f223f7c5157c457716bc2ad))
* **electricity:** two meters never show the same tenths digit ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([a1d15bb](https://github.com/Anuja-jayasinghe/personal-hub/commit/a1d15bb15836230bf7e2bf2b012a61eb07f65afd))
* finish the join of the page fixes ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([1ba01eb](https://github.com/Anuja-jayasinghe/personal-hub/commit/1ba01eb9f5fa2df2d5d8d9ff8a0cd52a309ffde8))
* **home:** a drag of the turntable no longer blocks the next key press or opens a page ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([7ddedaf](https://github.com/Anuja-jayasinghe/personal-hub/commit/7ddedaf04f49494b13bd63dd8d44ca0c3fc4944a))
* **home:** tiles animate when scrolled to, cheque count matches the wall, new loading shapes ([#366](https://github.com/Anuja-jayasinghe/personal-hub/issues/366)) ([ca8f573](https://github.com/Anuja-jayasinghe/personal-hub/commit/ca8f5739f2a224aacc3f634a56c97648d931fb1d))
* **reminders:** the amount sits under the title; close the gap under Home's meters ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([0145628](https://github.com/Anuja-jayasinghe/personal-hub/commit/0145628bfe3d32b7ea01228f1d35d5b2b35d850e))
* **shell:** a link tapped while offline keeps the readable page ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([5a27ce1](https://github.com/Anuja-jayasinghe/personal-hub/commit/5a27ce10a6bde3dcc618000b31ccf11707903840))
* **shell:** reminders styles, the 404 above the menu, the invite glow and small Settings faults ([3a30fdf](https://github.com/Anuja-jayasinghe/personal-hub/commit/3a30fdfb4707b470f5b2f0ad395537bbf543dd57))
* **shell:** reminders styles, the 404 above the menu, the invite glow and small Settings faults ([#361](https://github.com/Anuja-jayasinghe/personal-hub/issues/361)) ([426fde6](https://github.com/Anuja-jayasinghe/personal-hub/commit/426fde66662f68dc64e59e300f005f90e902b199))
* **shell:** report a failed reconnect only once it has failed, and set the iPhone web app tag ([#353](https://github.com/Anuja-jayasinghe/personal-hub/issues/353)) ([73703b8](https://github.com/Anuja-jayasinghe/personal-hub/commit/73703b85b3b7ad7328b5a4594ad10e131421400a))
* **shell:** the Electricity charts fill the page and the footer shows on scrolling ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([41a93ba](https://github.com/Anuja-jayasinghe/personal-hub/commit/41a93ba4145ba5fd2d70f96993fc5979de8add58))
* **shell:** two fingers on the trackpad go back again ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([16e0555](https://github.com/Anuja-jayasinghe/personal-hub/commit/16e0555fb1049646c591ff78ac25ad14b8b40a6e))
* **shell:** use the phone board's black hole and keep Go home responsive ([#353](https://github.com/Anuja-jayasinghe/personal-hub/issues/353)) ([4bff5d9](https://github.com/Anuja-jayasinghe/personal-hub/commit/4bff5d96ab55f5f3efdc1ecb065ed06fb9b8294b))
* **sign-in:** bring the form back when the last step fails ([#353](https://github.com/Anuja-jayasinghe/personal-hub/issues/353)) ([faeaf4d](https://github.com/Anuja-jayasinghe/personal-hub/commit/faeaf4d61c7a856b8a9800f9ebf3463066365004))
* **ui:** day-first dates, one title size, meter captions and Home's long list; sign in when sign-up is closed ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([fb872b3](https://github.com/Anuja-jayasinghe/personal-hub/commit/fb872b3cdde7a627df464c8d28e07a2f2f1ee0c5))
* **ui:** every Save button says its name again, and the live tests match the new design ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([80e6005](https://github.com/Anuja-jayasinghe/personal-hub/commit/80e6005b9261ecc9c935814e9642960c9556a43d))
* **ui:** match every page to its approved board ([49ae52c](https://github.com/Anuja-jayasinghe/personal-hub/commit/49ae52c16dbe50ecec96e83b0d1de696046d42c4))
* **ui:** match Reminders, Notifications, Settings and the 404 to their boards ([d7f9e2a](https://github.com/Anuja-jayasinghe/personal-hub/commit/d7f9e2a157f091a4911bfd702544fbb20fe54a65))
* **ui:** match Reminders, Notifications, Settings and the 404 to their boards ([#363](https://github.com/Anuja-jayasinghe/personal-hub/issues/363)) ([668fdab](https://github.com/Anuja-jayasinghe/personal-hub/commit/668fdab9ad5c736f905c5f639fbfed01940764c7))
* **ui:** one-line rule rows and the boards' notification topics ([#363](https://github.com/Anuja-jayasinghe/personal-hub/issues/363)) ([dd84ac2](https://github.com/Anuja-jayasinghe/personal-hub/commit/dd84ac2434f4f30c56c31529810386ea80d391d9))
* **ui:** Save buttons keep their name, and offline taps keep the page ([acc4a84](https://github.com/Anuja-jayasinghe/personal-hub/commit/acc4a849300f89ddff37e335a1007ce77fb2b3b6))
* **ui:** soft loader glow, cached loader keyframes, hide the living logo until the mark lands ([#359](https://github.com/Anuja-jayasinghe/personal-hub/issues/359)) ([dec2460](https://github.com/Anuja-jayasinghe/personal-hub/commit/dec2460e716c7b610f692d225a7fcf5f569e1714))
* **vehicles:** a paper added by mistake can be deleted, and the one before it is current again ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([3ca4464](https://github.com/Anuja-jayasinghe/personal-hub/commit/3ca446467fa6ef80b21a1e8f75ffafa2de959cad))
* **vehicles:** Add vehicle shows its header while access is checked; note the Reminders heading in C395 ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([b17eb12](https://github.com/Anuja-jayasinghe/personal-hub/commit/b17eb12ac71c13d058d904a65b293a32b024e0e2))
* **vehicles:** back to the drawn sizes, tiles and forms ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([b2dc10e](https://github.com/Anuja-jayasinghe/personal-hub/commit/b2dc10e01d25c7c8f780356f8acf93aac1e097cc))
* **vehicles:** bigger tiles and a roomier vehicle page ([8d3af6e](https://github.com/Anuja-jayasinghe/personal-hub/commit/8d3af6e920af3201e3b119de00b39c714fed4bcd))
* **vehicles:** delete looks like a button and archiving must be held ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([78742c4](https://github.com/Anuja-jayasinghe/personal-hub/commit/78742c4cfaf1dfb5edb6ea8d7f8fc0d3f16c9c05))
* **vehicles:** Documents has no search and no second Add a paper ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([578bb6c](https://github.com/Anuja-jayasinghe/personal-hub/commit/578bb6c71e75329c28f9922c8de6b53c46e9d279))
* **vehicles:** leave the year off this year's odometer and service dates ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([6f567a5](https://github.com/Anuja-jayasinghe/personal-hub/commit/6f567a5de9c5226594bb530817edc00e840ad675))
* **vehicles:** match the approved vehicle and warranty boards ([#371](https://github.com/Anuja-jayasinghe/personal-hub/issues/371)) ([42f25db](https://github.com/Anuja-jayasinghe/personal-hub/commit/42f25dbb329d5120e84949dc33dd249f1afbb216))
* **vehicles:** phone Manage sheet, Archive Undo and tested delayed deletes ([#347](https://github.com/Anuja-jayasinghe/personal-hub/issues/347)) ([404f7f4](https://github.com/Anuja-jayasinghe/personal-hub/commit/404f7f480a359756eb6ce382b2695b77a163c434))
* **vehicles:** phone top row, tablet header, photo sizes and oil card note ([#343](https://github.com/Anuja-jayasinghe/personal-hub/issues/343)) ([2cdbec5](https://github.com/Anuja-jayasinghe/personal-hub/commit/2cdbec5125eee92a9511ca6ab7ffefa8dc511fcc))
* **vehicles:** say licence everywhere, as on the boards ([26d176f](https://github.com/Anuja-jayasinghe/personal-hub/commit/26d176f693f7a5deb2e34abb643b763a956394f9))
* **vehicles:** say licence everywhere, as on the boards ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([d63e3e2](https://github.com/Anuja-jayasinghe/personal-hub/commit/d63e3e2daa96a7d0282eeede25e0b91888c9e0a8))
* **vehicles:** the Nothing yet row is gone from Documents ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([f060f11](https://github.com/Anuja-jayasinghe/personal-hub/commit/f060f11123e917aa897c41ddd2749a587de97f04))
* **vehicles:** viewer state, zoom, share and tile switching ([#345](https://github.com/Anuja-jayasinghe/personal-hub/issues/345)) ([ef3344d](https://github.com/Anuja-jayasinghe/personal-hub/commit/ef3344dd56feaec2dd0561d8c75e100d9940ddd2))
* **warranties:** keep the old receipt until the new one is saved, and a seller's end date ([#349](https://github.com/Anuja-jayasinghe/personal-hub/issues/349)) ([0742936](https://github.com/Anuja-jayasinghe/personal-hub/commit/0742936a4bac47fe4b6211306aa1cd7bc106453a))


### Performance

* **vehicles:** photos load faster and hand over smoothly ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([d8b45fb](https://github.com/Anuja-jayasinghe/personal-hub/commit/d8b45fb9d9671a43336b2ddb121736dd3526c27c))
* **vehicles:** the browser reuses cover photos for one hour ([#368](https://github.com/Anuja-jayasinghe/personal-hub/issues/368)) ([d88f0c4](https://github.com/Anuja-jayasinghe/personal-hub/commit/d88f0c438663a44929315aaf5bb4fc19724dc261))

## [1.2.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.2.0...v1.2.1) (2026-12-20)


### Fixes

* release the phone page title fix ([fc1497d](https://github.com/Anuja-jayasinghe/personal-hub/commit/fc1497d287486de40520229c0f19a3afb2019d9b))
* **ui:** keep page titles clear of their buttons on phones ([e319588](https://github.com/Anuja-jayasinghe/personal-hub/commit/e31958854c1d97787785e23d01c1a90d89d4ab53))
* **ui:** keep page titles clear of their buttons on phones ([3e10328](https://github.com/Anuja-jayasinghe/personal-hub/commit/3e103280b8a72a8ec9c0dc9f8915e1870c95fa32))

## [1.2.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.1.0...v1.2.0) (2026-12-20)


### Features

* **access:** add a Warranties section ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([52da98c](https://github.com/Anuja-jayasinghe/personal-hub/commit/52da98cd6efd400529c36335733f27153386fa93))
* **access:** simplify sharing to read-only and edit ([81a6f7d](https://github.com/Anuja-jayasinghe/personal-hub/commit/81a6f7db1005a5551644ce1e6bc2b790807eb804))
* **bills:** show payment total breakdown ([a1d0dab](https://github.com/Anuja-jayasinghe/personal-hub/commit/a1d0dab3edb8010b3f7a0712cf0af4e4c846ce21))
* **cheques:** manage blank outcomes on photo cards ([759887d](https://github.com/Anuja-jayasinghe/personal-hub/commit/759887dfecc41bfc83b9c661b074dd0a0a60c575))
* **cheques:** photo cards and blank outcomes ([940ce87](https://github.com/Anuja-jayasinghe/personal-hub/commit/940ce87e4eae62ab5b3ca18cd83ffc42bc9adc7f))
* **demo:** add invented warranties ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([dcf0d7b](https://github.com/Anuja-jayasinghe/personal-hub/commit/dcf0d7b861be1bdb1f7cb53b7b915cece29edeb9))
* **files:** guard private warranty files ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([c9c8018](https://github.com/Anuja-jayasinghe/personal-hub/commit/c9c8018bcaf12ca13c74b41e361bf175cafd1e77))
* **home:** show warranties at a glance ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([dda6d3d](https://github.com/Anuja-jayasinghe/personal-hub/commit/dda6d3d63e18ec4f5cb3f1a71573d3b40e3529de))
* release the redesigned household pages and the warranty vault ([88a4835](https://github.com/Anuja-jayasinghe/personal-hub/commit/88a483503ef5987d4709d2b6614c247b901de66c))
* **reminders:** list warranties, private ones for owners only ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([46bfebc](https://github.com/Anuja-jayasinghe/personal-hub/commit/46bfebc033a5469672da7111f2b803aa93cfa137))
* **ui:** keep desktop sidebar icon only ([20890e2](https://github.com/Anuja-jayasinghe/personal-hub/commit/20890e2e683c0e1e35d43de10d4f251fbf9d1cd0))
* **ui:** put meter actions first on home ([52f779d](https://github.com/Anuja-jayasinghe/personal-hub/commit/52f779dddd95e17ed082ccc4b7e590d913ea965c))
* **ui:** rebalance bills vehicles and reminders ([2050ec7](https://github.com/Anuja-jayasinghe/personal-hub/commit/2050ec71cc88169e376b2543c4bd76f8bc930ff3))
* **ui:** redesign household section pages ([398058d](https://github.com/Anuja-jayasinghe/personal-hub/commit/398058d253624287dc2c42e97dfa29612b93eda0))
* **ui:** redesign hub around household workflows ([3bc8038](https://github.com/Anuja-jayasinghe/personal-hub/commit/3bc8038b619b8029956b49c7494cbdfc0721bbff))
* **ui:** redesign the household pages and add the warranty vault ([97c591e](https://github.com/Anuja-jayasinghe/personal-hub/commit/97c591e9ab9183fd0898e5244e49f601cf456a5b))
* **ui:** refine section hierarchy and density ([b47a3eb](https://github.com/Anuja-jayasinghe/personal-hub/commit/b47a3eba36dfb7258eb2ff7dd5f9fd7e0c07337c))
* **warranties:** add item, cover and claim actions ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([3789b54](https://github.com/Anuja-jayasinghe/personal-hub/commit/3789b546a7fa2e8db50fd75d47a4ed2d34747693))
* **warranties:** add tables with row-level security ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([9c16333](https://github.com/Anuja-jayasinghe/personal-hub/commit/9c1633372acb889ffeaf0a2dd2408c0a0662be49))
* **warranties:** add the claim form ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([558e51b](https://github.com/Anuja-jayasinghe/personal-hub/commit/558e51b3569782d19cbb92d047f74ac9bc83bdd6))
* **warranties:** add the item and cover forms ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([ed1b6d8](https://github.com/Anuja-jayasinghe/personal-hub/commit/ed1b6d8c21d779ee70c3f49744b1e62772f321f5))
* **warranties:** add the item page with files and claims ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([e37ddd1](https://github.com/Anuja-jayasinghe/personal-hub/commit/e37ddd12fefeeecbd048036b743fbeb1378b1ae1))
* **warranties:** add the list page ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([a713f78](https://github.com/Anuja-jayasinghe/personal-hub/commit/a713f78ff7425a81b463e1169410a4adcd032dc8))
* **warranties:** add the module to navigation ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([831d782](https://github.com/Anuja-jayasinghe/personal-hub/commit/831d782645dcff85a6d871923bc2e37934462c04))
* **warranties:** add the warranty vault with private and shared items ([4cd7836](https://github.com/Anuja-jayasinghe/personal-hub/commit/4cd7836df24f469407202aed25ff14c36fa1a5aa))
* **warranties:** build end-of-cover reminders and notices ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([cc486f0](https://github.com/Anuja-jayasinghe/personal-hub/commit/cc486f008ed9bc62d62db5fe637f8d6d36857cff))
* **warranties:** keep private items out of reads ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([2b34664](https://github.com/Anuja-jayasinghe/personal-hub/commit/2b34664b4bd2ca4232df7253a8edfe8334a1a32b))
* **warranties:** validate items, covers and claims ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([f125719](https://github.com/Anuja-jayasinghe/personal-hub/commit/f12571951201b96e29629954f2cbed4577b73200))
* **warranties:** work out cover end dates and states ([#308](https://github.com/Anuja-jayasinghe/personal-hub/issues/308)) ([9b1fa85](https://github.com/Anuja-jayasinghe/personal-hub/commit/9b1fa85236547b39026a33c1f4fa6ede7f7dc2c4))


### Fixes

* attach cheque front photo during creation ([e41bdbb](https://github.com/Anuja-jayasinghe/personal-hub/commit/e41bdbb2968392efe820853d9663cf596f472b2f))
* **cheques:** guard concurrent blank status changes ([334372d](https://github.com/Anuja-jayasinghe/personal-hub/commit/334372d2db18ac2adbf913542aaef26c0d4d4e50))
* clarify tabs and compact vehicle cards ([9e8b783](https://github.com/Anuja-jayasinghe/personal-hub/commit/9e8b783f59505516e3cdd9312e11b7a5583e7c1a))
* derive electricity bill dates from issue date ([34edefb](https://github.com/Anuja-jayasinghe/personal-hub/commit/34edefb0f42a91d28a10c2769412ac84cb86634e))
* include all unpaid electricity bills in total ([d516606](https://github.com/Anuja-jayasinghe/personal-hub/commit/d516606c435b2a4b9c68d56615b009d3b8a54b64))
* **notifications:** retry uncertain email sends safely ([1d5ccfe](https://github.com/Anuja-jayasinghe/personal-hub/commit/1d5ccfefaf93d69c73931070f40ea2888e6487cc))
* polish cheque actions and image handling ([7f42222](https://github.com/Anuja-jayasinghe/personal-hub/commit/7f42222937317382beea19ad3dd1f9d3ece68185))
* preserve private image cover caching ([c30127a](https://github.com/Anuja-jayasinghe/personal-hub/commit/c30127a068e6e0f58910f7655bc46f334a84d28c))
* **ui:** balance small vehicle collections ([e416d6f](https://github.com/Anuja-jayasinghe/personal-hub/commit/e416d6f1aecc96213d9b019a0ca836b7d8211fb0))
* **ui:** polish mobile loading and navigation feedback ([eac0105](https://github.com/Anuja-jayasinghe/personal-hub/commit/eac01053a791fb844f2adcf8f072e41e42529a3e))
* **ui:** restore signature blue theme ([30cbed3](https://github.com/Anuja-jayasinghe/personal-hub/commit/30cbed30cbbdc29411234b2c04472139deeab983))

## [1.1.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.0.2...v1.1.0) (2026-12-08)

### Features

* **Cheques:** record dated, undated and signed blank/security cheques; get deposit reminders that stop when marked deposited; track realisation, bounce and settlement; attach private images and return CRNs; archive completed records ([#299](https://github.com/Anuja-jayasinghe/personal-hub/pull/299)).

### Fixes

* **Cheques:** validate deposit dates, protect owner access and private files, and prevent duplicate image slots ([#299](https://github.com/Anuja-jayasinghe/personal-hub/pull/299)).
* **Electricity:** show recorded meter check dates on Electricity and Home instead of relative wording ([#301](https://github.com/Anuja-jayasinghe/personal-hub/pull/301)).
* **Dependencies:** patch audited development dependencies ([5e5afcb](https://github.com/Anuja-jayasinghe/personal-hub/commit/5e5afcbc6633a13ec559016712cbdd1a04001135)).

## [1.0.2](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.0.1...v1.0.2) (2026-12-06)


### Fixes

* polish electricity bills and vehicle covers ([#295](https://github.com/Anuja-jayasinghe/personal-hub/issues/295)) ([6ed5269](https://github.com/Anuja-jayasinghe/personal-hub/commit/6ed5269a19219fbc78766d82dafef7f213af71c1))
* release Hub v1.0.2 ([b948d06](https://github.com/Anuja-jayasinghe/personal-hub/commit/b948d06d1bd97e03483eeeec7b737545ee3f713d))
* retire the standalone Notes section ([#294](https://github.com/Anuja-jayasinghe/personal-hub/issues/294)) ([4a397e5](https://github.com/Anuja-jayasinghe/personal-hub/commit/4a397e5683ca7290b274b3ef4fda32ad0f93d839))

## [1.0.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v1.0.0...v1.0.1) (2026-12-03)


### Features

* polish the stable Hub experience ([#281](https://github.com/Anuja-jayasinghe/personal-hub/issues/281)) ([#282](https://github.com/Anuja-jayasinghe/personal-hub/issues/282)) ([222bb03](https://github.com/Anuja-jayasinghe/personal-hub/commit/222bb035c685a80d6276121a983c0cf11f0dc29d))
* show scheduled notification check health ([#288](https://github.com/Anuja-jayasinghe/personal-hub/issues/288)) ([8b51a6b](https://github.com/Anuja-jayasinghe/personal-hub/commit/8b51a6b4afe32ae85dc7c019b2891ff224188a3d))


### Fixes

* ship Hub maintenance update v1.0.1 ([#285](https://github.com/Anuja-jayasinghe/personal-hub/issues/285)) ([de049ea](https://github.com/Anuja-jayasinghe/personal-hub/commit/de049ea6e00b612fb5ceaa6d42733946b4eea8a5))


### Performance

* serve smaller private vehicle cover photos ([#287](https://github.com/Anuja-jayasinghe/personal-hub/issues/287)) ([49642a9](https://github.com/Anuja-jayasinghe/personal-hub/commit/49642a9a02a59c01dc70e73b6f7ff8b6ac0cd5b0))


### Docs

* record Hub release policy ([#289](https://github.com/Anuja-jayasinghe/personal-hub/issues/289)) ([5bf4397](https://github.com/Anuja-jayasinghe/personal-hub/commit/5bf4397f9ba02bef7461b0526b03cc625381ef6c))

## [1.0.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.26.0...v1.0.0) (2026-11-25)

**The First Stable Home** — the milestone that begins hub’s stable v1.x releases.


### Features

* **db:** use the transaction pooler safely and prepare the 1.0.0 docs ([#278](https://github.com/Anuja-jayasinghe/personal-hub/issues/278)) ([#280](https://github.com/Anuja-jayasinghe/personal-hub/issues/280)) ([3f55edc](https://github.com/Anuja-jayasinghe/personal-hub/commit/3f55edc46f87d3c86cfea8e8ce070db28da907c6))
* **home:** a more welcoming Home that uses the screen ([#249](https://github.com/Anuja-jayasinghe/personal-hub/issues/249)) ([bbdbdc7](https://github.com/Anuja-jayasinghe/personal-hub/commit/bbdbdc7a48dc723b81fb4819c9e74ff215f1f99c)), closes [#218](https://github.com/Anuja-jayasinghe/personal-hub/issues/218)

## [0.26.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.25.3...v0.26.0) (2026-11-25)


### Features

* **ui:** a quiet footer on every page, the same signature as the SolarEdge dashboard ([#275](https://github.com/Anuja-jayasinghe/personal-hub/issues/275)) ([#276](https://github.com/Anuja-jayasinghe/personal-hub/issues/276)) ([37c4129](https://github.com/Anuja-jayasinghe/personal-hub/commit/37c41298c091d52891561926ba62ae747d1c026e))

## [0.25.3](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.25.2...v0.25.3) (2026-11-25)


### Fixes

* **ui:** phone polish round two ([#270](https://github.com/Anuja-jayasinghe/personal-hub/issues/270)) ([#271](https://github.com/Anuja-jayasinghe/personal-hub/issues/271)) ([d2dfa5c](https://github.com/Anuja-jayasinghe/personal-hub/commit/d2dfa5c61498bdc041465aea7187be3e8dc447b3))

## [0.25.2](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.25.1...v0.25.2) (2026-11-25)


### Fixes

* **people:** read the clock at request time in the sign-up banner ([#267](https://github.com/Anuja-jayasinghe/personal-hub/issues/267)) ([#268](https://github.com/Anuja-jayasinghe/personal-hub/issues/268)) ([8b38e35](https://github.com/Anuja-jayasinghe/personal-hub/commit/8b38e356db8431146459f0066241667e3b0cf055))

## [0.25.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.25.0...v0.25.1) (2026-11-25)


### Fixes

* **vehicles:** wrap a long insurer name on the glance card instead of cutting it ([#264](https://github.com/Anuja-jayasinghe/personal-hub/issues/264)) ([#265](https://github.com/Anuja-jayasinghe/personal-hub/issues/265)) ([121f99f](https://github.com/Anuja-jayasinghe/personal-hub/commit/121f99f496885c50648aee64011d65d638a872b7))

## [0.25.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.24.1...v0.25.0) (2026-11-25)


### Features

* **db:** make the database pool size a setting and document the transaction-pooler switch ([#258](https://github.com/Anuja-jayasinghe/personal-hub/issues/258)) ([444306d](https://github.com/Anuja-jayasinghe/personal-hub/commit/444306dede890a884ae562f3b9082e8811feacd9))

## [0.24.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.24.0...v0.24.1) (2026-11-25)


### Fixes

* **db:** free idle database connections after 4 seconds on Vercel ([#253](https://github.com/Anuja-jayasinghe/personal-hub/issues/253)) ([#254](https://github.com/Anuja-jayasinghe/personal-hub/issues/254)) ([060ba18](https://github.com/Anuja-jayasinghe/personal-hub/commit/060ba181b9960021ad1bc56d70297a295d3cada9))

## [0.24.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.23.1...v0.24.0) (2026-11-24)


### Features

* **ui:** gesture controls for the installed app, sheets and vehicle tabs ([#247](https://github.com/Anuja-jayasinghe/personal-hub/issues/247)) ([6bfa1d3](https://github.com/Anuja-jayasinghe/personal-hub/commit/6bfa1d3fa7f0c74d11a660f35a62196b461c79de))

## [0.23.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.23.0...v0.23.1) (2026-11-24)


### Fixes

* **ui:** phone polish, touch targets, forms and light mode ([#245](https://github.com/Anuja-jayasinghe/personal-hub/issues/245)) ([377b4cd](https://github.com/Anuja-jayasinghe/personal-hub/commit/377b4cd61b65b7713f8240c6878850a007a654c5))

## [0.23.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.22.1...v0.23.0) (2026-11-24)


### Features

* **people:** invite people by email with a branded sign-up link ([#243](https://github.com/Anuja-jayasinghe/personal-hub/issues/243)) ([1a03a0c](https://github.com/Anuja-jayasinghe/personal-hub/commit/1a03a0c9b4248ad5b1cc6ccf5454baae9bdfba04))

## [0.22.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.22.0...v0.22.1) (2026-11-24)


### Fixes

* **bills:** do not show or remind a monthly bill before it can be paid ([#241](https://github.com/Anuja-jayasinghe/personal-hub/issues/241)) ([ad98f5f](https://github.com/Anuja-jayasinghe/personal-hub/commit/ad98f5f6a0717be9423b4f43b827e2691c885ca6))

## [0.22.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.21.0...v0.22.0) (2026-11-24)


### Features

* **vehicles:** a better-looking vehicle hero and Overview ([#238](https://github.com/Anuja-jayasinghe/personal-hub/issues/238)) ([0fabac0](https://github.com/Anuja-jayasinghe/personal-hub/commit/0fabac0628b8bb70328a7b9e1b7d160246df457e)), closes [#237](https://github.com/Anuja-jayasinghe/personal-hub/issues/237)

## [0.21.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.20.0...v0.21.0) (2026-11-24)


### Features

* **vehicles:** new-vehicle checklist, service files in Documents and sparse-state polish ([#234](https://github.com/Anuja-jayasinghe/personal-hub/issues/234)) ([9518354](https://github.com/Anuja-jayasinghe/personal-hub/commit/9518354ce8f61797fe013469f32faa71ddf019da))

## [0.20.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.19.0...v0.20.0) (2026-11-24)


### Features

* **vehicles:** two tabs, Overview and Documents, with old links kept working ([#232](https://github.com/Anuja-jayasinghe/personal-hub/issues/232)) ([35a8708](https://github.com/Anuja-jayasinghe/personal-hub/commit/35a8708b5111c3456f86fa422f2ab040c2a14e25))

## [0.19.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.18.0...v0.19.0) (2026-11-24)


### Features

* **vehicles:** the new Overview with a Needs you bar, cards and detail sheets ([#230](https://github.com/Anuja-jayasinghe/personal-hub/issues/230)) ([4426b13](https://github.com/Anuja-jayasinghe/personal-hub/commit/4426b13d5f8c20cc894afb3de2da756da75f8e93))

## [0.18.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.17.0...v0.18.0) (2026-11-24)


### Features

* **vehicles:** one flow for papers, where a paper creates its record ([#228](https://github.com/Anuja-jayasinghe/personal-hub/issues/228)) ([c181c57](https://github.com/Anuja-jayasinghe/personal-hub/commit/c181c5707559d766dbf3cebffb296a32c0bb16aa))

## [0.17.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.16.0...v0.17.0) (2026-11-24)


### Features

* **vehicles:** one Add button, the oil-change marker and files on services ([#225](https://github.com/Anuja-jayasinghe/personal-hub/issues/225)) ([cb55aa6](https://github.com/Anuja-jayasinghe/personal-hub/commit/cb55aa6781074d9f0dec8be8411e243734ee19a4))

## [0.16.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.15.2...v0.16.0) (2026-11-24)


### Features

* **notifications:** notices for shared people ([#212](https://github.com/Anuja-jayasinghe/personal-hub/issues/212)) ([3ec72aa](https://github.com/Anuja-jayasinghe/personal-hub/commit/3ec72aa880d33eee770e880cd09321697af047e8))

## [0.15.2](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.15.1...v0.15.2) (2026-11-24)


### Fixes

* **vehicles:** Documents tiles open their paper and empty ones are hidden ([#213](https://github.com/Anuja-jayasinghe/personal-hub/issues/213)) ([8d8bb06](https://github.com/Anuja-jayasinghe/personal-hub/commit/8d8bb06c4f0244ff1f32a4cbeb46060f85ea76ba))

## [0.15.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.15.0...v0.15.1) (2026-11-24)


### Fixes

* **security:** response headers, no-index and shadcn as a dev dependency ([#209](https://github.com/Anuja-jayasinghe/personal-hub/issues/209)) ([669fb4c](https://github.com/Anuja-jayasinghe/personal-hub/commit/669fb4cdec9950776c31967bf547ae39c50d023b))

## [0.15.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.14.0...v0.15.0) (2026-11-24)


### Features

* **notifications:** slab limit, missed reading and sign-up notices ([#206](https://github.com/Anuja-jayasinghe/personal-hub/issues/206)) ([147b792](https://github.com/Anuja-jayasinghe/personal-hub/commit/147b792823b5d19471270c8d08c46d779c0fca93))

## [0.14.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.13.0...v0.14.0) (2026-11-24)


### Features

* **notifications:** plan-ahead email to Gmail ([#203](https://github.com/Anuja-jayasinghe/personal-hub/issues/203)) ([da45a07](https://github.com/Anuja-jayasinghe/personal-hub/commit/da45a0707d970977b7c498c97ca10507f4437a55))

## [0.13.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.12.0...v0.13.0) (2026-11-23)


### Features

* **notifications:** act-now push on iPhone ([#201](https://github.com/Anuja-jayasinghe/personal-hub/issues/201)) ([8b764b7](https://github.com/Anuja-jayasinghe/personal-hub/commit/8b764b7e2b449a76bada9122911099f24947bb76))

## [0.12.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.11.0...v0.12.0) (2026-11-23)


### Features

* **vehicles:** documents by category with an on-page viewer ([#199](https://github.com/Anuja-jayasinghe/personal-hub/issues/199)) ([1b4169e](https://github.com/Anuja-jayasinghe/personal-hub/commit/1b4169e4477338a0b66af98c83a74df1b150b1d0))

## [0.11.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.10.1...v0.11.0) (2026-11-23)


### Features

* **notifications:** send log, planner and the silent daily run ([#198](https://github.com/Anuja-jayasinghe/personal-hub/issues/198)) ([8d384e8](https://github.com/Anuja-jayasinghe/personal-hub/commit/8d384e818ce3ecb41fc8003b00e59d827a404f56))

## [0.10.1](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.10.0...v0.10.1) (2026-11-23)


### Chores

* release 0.10.1 ([#191](https://github.com/Anuja-jayasinghe/personal-hub/issues/191)) ([bb582c5](https://github.com/Anuja-jayasinghe/personal-hub/commit/bb582c5124388ef88a63a12158068828f40ff837))

## [0.10.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.9.0...v0.10.0) (2026-11-23)


### Features

* **vehicles:** a vehicle can ignore its emission test odometers ([#184](https://github.com/Anuja-jayasinghe/personal-hub/issues/184)) ([#185](https://github.com/Anuja-jayasinghe/personal-hub/issues/185)) ([ea141d9](https://github.com/Anuja-jayasinghe/personal-hub/commit/ea141d92df44a4e456c9c05031a78739c7d71e76))

## [0.9.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.8.0...v0.9.0) (2026-11-23)


### Features

* **vehicles:** name documents by the convention from data the hub asks for ([#179](https://github.com/Anuja-jayasinghe/personal-hub/issues/179)) ([#180](https://github.com/Anuja-jayasinghe/personal-hub/issues/180)) ([5412117](https://github.com/Anuja-jayasinghe/personal-hub/commit/54121171e3a8917a90ceeb635cbb532dcdd5075e))
* **vehicles:** odometer timeline from readings, services and emission tests ([#181](https://github.com/Anuja-jayasinghe/personal-hub/issues/181)) ([#183](https://github.com/Anuja-jayasinghe/personal-hub/issues/183)) ([7d83dec](https://github.com/Anuja-jayasinghe/personal-hub/commit/7d83dec42820c052f6a2d79a795b066777d66ec5))

## [0.8.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.7.0...v0.8.0) (2026-11-22)


### Features

* **vehicles:** placeholders that look like each vehicle ([#172](https://github.com/Anuja-jayasinghe/personal-hub/issues/172)) ([#173](https://github.com/Anuja-jayasinghe/personal-hub/issues/173)) ([bf72caa](https://github.com/Anuja-jayasinghe/personal-hub/commit/bf72caaa0d2bab2c9e7ec11262d89f70e2d93223))

## [0.7.0](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.6.3...v0.7.0) (2026-11-22)


### Features

* **electricity:** switch the live meter from its IDLE tag ([#171](https://github.com/Anuja-jayasinghe/personal-hub/issues/171)) ([9a5ca11](https://github.com/Anuja-jayasinghe/personal-hub/commit/9a5ca1171daff0d435ae3dd3f4859e7e1af681d7)), closes [#170](https://github.com/Anuja-jayasinghe/personal-hub/issues/170)
* **vehicles:** the government number plate on the vehicle card ([#166](https://github.com/Anuja-jayasinghe/personal-hub/issues/166)) ([5aa1cbe](https://github.com/Anuja-jayasinghe/personal-hub/commit/5aa1cbeddf5c0fb1a3a903dff03473899dda4801)), closes [#165](https://github.com/Anuja-jayasinghe/personal-hub/issues/165)

## [0.6.3](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.6.2...v0.6.3) (2026-11-22)


### Fixes

* **access:** one section rule for vehicle files ([#162](https://github.com/Anuja-jayasinghe/personal-hub/issues/162)) ([eb1af4d](https://github.com/Anuja-jayasinghe/personal-hub/commit/eb1af4dec952dfe8713c6e80bc64f21ff026b358)), closes [#161](https://github.com/Anuja-jayasinghe/personal-hub/issues/161)
* **layout:** use the whole width at 80% zoom ([#159](https://github.com/Anuja-jayasinghe/personal-hub/issues/159)) ([#160](https://github.com/Anuja-jayasinghe/personal-hub/issues/160)) ([5394d08](https://github.com/Anuja-jayasinghe/personal-hub/commit/5394d08fed03b628a4fc441fa70d086b8ab754e8))
* **settings:** use the full width on desktop ([#156](https://github.com/Anuja-jayasinghe/personal-hub/issues/156)) ([#157](https://github.com/Anuja-jayasinghe/personal-hub/issues/157)) ([86e3e1b](https://github.com/Anuja-jayasinghe/personal-hub/commit/86e3e1bf2e31747586ac5316c4654627f8006d5f))

## [0.6.2](https://github.com/Anuja-jayasinghe/personal-hub/compare/v0.6.1...v0.6.2) (2026-11-20)


### Fixes

* keep Supabase awake with a read-only query every 3 days ([#153](https://github.com/Anuja-jayasinghe/personal-hub/issues/153)) ([#154](https://github.com/Anuja-jayasinghe/personal-hub/issues/154)) ([1ae7684](https://github.com/Anuja-jayasinghe/personal-hub/commit/1ae768429ac15f196111997cfb8a801a9b35ff16))

## 0.6.1 — 2026-11-20 (pre-release)

- **Fixed**: signed-in pages on the live site stayed on the loading skeleton; the hub now reaches the database through Supabase's session pooler (C119).
- **Added**: `pnpm e2e`, a Playwright end-to-end test of sharing against the live site (C121). It completes the hosting checks.

## 0.6.0 — 2026-11-20 (pre-release)

The first versioned release: what is live at https://hub.anujajay.com.

- **Electricity**: two meters with the 120 / 180 slab rule, readings, the live meter, bills and the usage instruments.
- **Bills & subscriptions**: recurring items, payments, the calendar and monthly commitments.
- **Vehicles**: plates in the address, renewals (licence, insurance, emission test), services, mileage and documents.
- **Reminders, tasks and notes** across every section.
- **Settings**: editable rules, data and backup downloads.
- **Sharing**: people and access per section (Hidden / See / Add / Edit), with approval for people who sign in by themselves.
- **Demo**: signed-out visitors and people waiting for approval see the whole hub with sample data that never touches the real database.
- **Hosting**: Vercel (Singapore) on hub.anujajay.com, Clerk production login with email code and Google, Supabase through the session pooler.
