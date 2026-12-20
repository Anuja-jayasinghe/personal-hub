# Changelog

Versions follow semver: **major** for changes that break how the hub is used or stored, **minor** for new features, **patch** for fixes (while below 1.0, breaking changes bump the minor). Since 0.6.1 they are automatic (DECISIONS C123): pull request titles follow Conventional Commits (`feat: …`, `fix: …`), release-please keeps a release pull request with the next version and its notes, and merging it tags `vX.Y.Z` and publishes the GitHub release (pre-release below 1.0). 0.6.0 and 0.6.1 were versioned by hand (C120).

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
