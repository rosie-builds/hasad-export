# HASAD — Agricultural Export (concept site)

A bilingual (English / Arabic) company website for **HASAD**, a fictional Egyptian
grower-packer-exporter of citrus, dates, grapes and vegetables.

> HASAD is not a real company. Products, volumes, certifications, ports and contact
> details on the site are illustrative only.

## Live

- Site: https://hasad-export.vercel.app

## What is in it

- **Editorial hero** with a three-line masked headline, slow image reveal, live counters
  and a fixed reading-progress rule.
- **Product catalogue** — 8 lines with calibre / brix / packing specs, season tags and
  category filters (citrus, fruit, vegetables, dates).
- **Supply chain** — six numbered steps from field QC to reefer, plus the packhouse block
  and a quality-lab band.
- **Certifications** — GlobalGAP, ISO 22000, HACCP, BRCGS, SMETA, EU Organic as content cards.
- **Markets & export map** — volume-share bars per region and a dotted world map with
  animated shipping arcs from Damietta, with hoverable ports.
- **RFQ form** — product chips, incoterm, volume, client-side validation and a reference
  number on submit. It validates and confirms locally; nothing is transmitted.
- **Arabic / English toggle** with full RTL layout and El Messiri, **light / dark theme**,
  both remembered between visits.

## Tech

React 18 + Vite + TypeScript, hand-written CSS (no UI framework), a canvas-drawn dotted
world map generated from Natural Earth land data, IntersectionObserver reveals, CSS
keyframe motion, `prefers-reduced-motion` respected.

All photography is AI-generated for this concept.

## Screenshots

| Desktop | |
| --- | --- |
| ![Hero](readme-assets/01-desktop-hero.jpg) | ![Products](readme-assets/02-desktop-products.jpg) |
| ![Markets and export map](readme-assets/03-desktop-markets.jpg) | ![Quote form](readme-assets/04-desktop-quote.jpg) |
| ![Dark mode](readme-assets/05-desktop-dark.jpg) | ![Arabic](readme-assets/06-desktop-arabic.jpg) |

| Mobile | |
| --- | --- |
| ![Mobile hero](readme-assets/07-mobile-hero.jpg) | ![Mobile products](readme-assets/08-mobile-products.jpg) |

## Run locally

```bash
npm install
npm run dev
npm run build
```

## Structure

```
src/App.tsx        page sections, map, form
src/content.ts     all EN/AR copy and catalogue data
src/worldDots.ts   generated dotted world map (equirectangular)
src/styles.css     design system, motion, RTL and dark theme
public/img         AI-generated imagery
```
