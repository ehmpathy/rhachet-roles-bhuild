# F12: the wake cli reads its args the way every cli of this repo does

## .the fork

`cliBulletinWake` reads four required flags through `getCliArgs`. an absent flag prints `⛈️ error: input invalid · --slug is required` and exits 1. a reviewer asks for a ConstraintError and exit 2, plus `--help`.

- A. a bespoke parse in this one cli, with its own ConstraintErrors and help
- B. the shared `getCliArgs`, as every cli entry in `src/contract/cli/` reads its args

## .taken: B

- **no human calls it.** its one caller is `bulletin.sh` set, which always passes all four flags from values it just validated; the human surface is `rhx bulletin`, which has `--help` and names each fix
- **one parse for every cli.** a fix to the shared parse (exit 2 for an absent flag) belongs in `getCliArgs`, so each cli gains it at once; a bespoke parse here would fork the contract

## .rework

clean.

## .confidence: 85%

## .verdict

the driver's call; disputed on review (r9.nitpick.5), open for the council.

## .where

`src/contract/cli/bulletinWake.ts`; `src/infra/cli/getCliArgs.ts`.
