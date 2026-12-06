# seed S9 · one-phone-scheme-with-an-adapter-grain

## .said

> hmmm. so if slack is a different address now... wait. why not address = phone://adapt=slack/org=xyz/${channel|member}=abc ?

> where each adapter gets its own adapt=$supplier notation

> yeah

## .settled

- one scheme, `phone://`, for every address; no `slack://`
- the transport is a grain of the address: `adapt=slack`
- the org is a grain: `org=<org>`, whose slack app posts
- the kind and name close the address: `member=<name>` or `channel=<name>`
- each adapter declares its own grains after `adapt=<supplier>`; slack's are `org=` then `member=` | `channel=`

## .landed

- this route: every slack address in the vision; F10 settled
