# Malika's portfolio

A personal portfolio for Malika's studies, interests, and early projects, styled as a dark Magical Academy with obsidian surfaces and restrained gold details.

## Pages

- `index.html` — introduction, portrait, languages, and hobbies
- `about.html` — exam results, school recognition, and extracurricular certificates
- `projects.html` — Logic Gates, Hour of Code, and Robotics with project descriptions
- `arcade.html` — a side-scrolling climb through four stacked academy floors: Profile, Academic Milestones, Projects, and Extracurricular

## Project structure

```text
.
├── index.html
├── about.html
├── projects.html
├── arcade.html
├── css/
│   └── style.css
├── js/
│   └── arcade.js
├── images/
│   ├── profile (1).jpg
│   ├── logic-gates.jpg
│   ├── hour-of-code.jpg
│   └── robotics.jpg
└── README.md
```

## Technologies

The site uses HTML, CSS, and vanilla JavaScript. All pages share `css/style.css`; the Arcade scene is drawn and animated with the Canvas API in `js/arcade.js`. No packages or build step are needed.

## Arcade controls

- Walk with the left/right arrow keys or A/D.
- Jump with Space, W, or the up arrow.
- Scroll over the game scene to move through the floors and stairs.
- Use the on-screen arrows and Jump button on touch devices.
- Approach glowing floor sigils to open portfolio notes, and jump to collect the four floating star-seals.
- Restart returns to the first hall and resets collected seals.

## Images

The Home portrait currently uses `images/profile (1).jpg`. Project previews use `logic-gates.jpg`, `hour-of-code.jpg`, and `robotics.jpg`. The About page's school and extracurricular cards are text-based and do not need image files.

Open `index.html` in a browser to preview the site. It is static and can also be hosted with GitHub Pages. Each page footer links to the [project repository](https://github.com/malika2009-blip/malika2009-blip.github.io).
