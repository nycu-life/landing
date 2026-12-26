# UX review, December 2026

Four blind rounds on the whole site (Ghost theme, Wish Pool, moderation workspace, install
page, error pages) before this change was proposed. Each round used a fresh **Claude Opus
5.6 (effort high)** reviewer with no other context and three screenshot sets in random
A/B/C order: before (`main` at `5aeba37`), the round's build, and five reference pages
(Linear, Linear changelog, Raycast, Raycast blog, Canny). The brief is
[`../brief.md`](../brief.md) with its coverage list extended by the states added here.
76 to 79 states per set, at 1440 px and/or 390 px, same fixture data and clock.

Mean of the 12 category scores:

| Round | Build     | Before |      New | Reference | Raw review           |
| ----- | --------- | -----: | -------: | --------: | -------------------- |
| r1    | `8e10eaa` |   6.54 |     7.96 |      8.33 | [r1](r1-opus-5-6.md) |
| r2    | `34110e3` |   6.17 |     8.21 |      8.29 | [r2](r2-opus-5-6.md) |
| r3    | `b98c1e4` |   6.21 | **8.38** |      8.25 | [r3](r3-opus-5-6.md) |
| r4    | `aacc53a` |   6.17 |     8.29 |      8.42 | [r4](r4-opus-5-6.md) |

**Stopping.** Rounds 2–4 stayed within 0.17, about the movement of the unchanged reference
set (8.25–8.42), so they are not a measurable climb and design iteration stopped. The
commits after `aacc53a` fix defects from round 4 and from code review, and apply two owner
decisions of 25 December: the brand blue stays `#0045f2`, and the home opening stays
artwork only as in #143. Rounds 2–4 were scored with `#3333ff` and a line of copy under the
machine, so no score describes the final build.

A later independent check of the animated home story found two scrolling defects that the
still captures could not show: the openings chapter was cut on short phones, and a wheel or
swipe on the FAQ notebook never reached the page. Both are fixed; `images/faq-scroll*` and
`images/join-short-*` show them with motion on, after the same real gestures.

Two owner decisions of 27 December came out of the review of that build. The product
selector above the home products is gone; the original dots under the phone, the arrows, a
swipe or a scroll still reach all four. The FAQ stays on the designer's notebook, enlarged
at every size, instead of the paper pad drawn in CSS for phones. The raw reviews describe
the earlier selector and pad.

Fixture accounts, wishes and posts are invented. The team film is masked in the images here.
