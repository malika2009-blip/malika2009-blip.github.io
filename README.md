# Malika's portfolio

A small portfolio site for Malika's studies, interests, and early projects. It uses a dark Magical Academy theme with gold accents.

## Pages

- `index.html` — introduction, portrait, languages, and hobbies
- `about.html` — exam results, school certificates, and gymnastics recognition
- `projects.html` — three projects with spaces for descriptions and optional links
- `arcade.html` — an interactive spellbook quiz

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
│   └── .gitkeep
└── README.md
```

## Technologies

The pages are written in HTML and styled with the shared stylesheet at `css/style.css`. The Arcade quiz uses plain JavaScript in `js/arcade.js`. There are no packages or build step.

## Add your own details

- Replace text in the HTML pages with your own details.
- Add your portrait as `images/profile.jpg`.
- Add certificate images as `academic-certificate-1.jpg`, `academic-certificate-2.jpg`, `gymnastics-certificate.jpg`, and `appreciation-letter.jpg`.
- Add project previews as `project-1.jpg`, `hour-of-code.jpg`, and `robotics.jpg`.
- Fill in the project description and optional YouTube or project link spaces in `projects.html`.

The image slots show a short prompt until the matching file is added. You can change image filenames by editing the corresponding `src` values in the HTML.

Each page footer links to the [project repository](https://github.com/2009-blip/2009-blip.github.io).

Open `index.html` in a browser to preview the site. Since it is a static site, it can also be hosted with GitHub Pages.
