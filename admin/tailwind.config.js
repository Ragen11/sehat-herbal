/** @type {import('tailwindcss').Config} */
// Token diambil dari desain Stitch (Botanical Clinical Intelligence)
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: { extend: {
  "boxShadow": { "card": "0 4px 16px -2px rgba(31,27,22,0.05), 0 0 0 1px rgba(31,27,22,0.05)", "pop": "0 12px 32px -8px rgba(27,59,43,0.18)" },
  "colors": {
    "surface-container-low": "#f1ece2",
    "surface": "#f7f4ee",
    "secondary": "#245840",
    "on-secondary-container": "#1b4332",
    "on-secondary-fixed": "#132d20",
    "on-surface": "#1f1b16",
    "on-error-container": "#7d221b",
    "secondary-container": "#e1ece5",
    "on-background": "#1f1b16",
    "tertiary-fixed": "#f3e3d8",
    "primary-fixed": "#dce8e0",
    "primary": "#132d20",
    "on-tertiary": "#fdfbf7",
    "on-primary-container": "#c7d9ce",
    "tertiary-fixed-dim": "#e8cebd",
    "surface-container-highest": "#d8cebc",
    "surface-container-high": "#e2d9c9",
    "surface-tint": "#245840",
    "surface-dim": "#e2d9c9",
    "secondary-fixed": "#dce8e0",
    "surface-variant": "#eae3d6",
    "tertiary": "#6e3219",
    "on-primary-fixed": "#132d20",
    "on-primary-fixed-variant": "#244a37",
    "on-tertiary-fixed-variant": "#7a371a",
    "surface-container": "#eae3d6",
    "background": "#f7f4ee",
    "secondary-fixed-dim": "#c5dacd",
    "on-tertiary-container": "#b8542c",
    "inverse-on-surface": "#f7f4ee",
    "on-tertiary-fixed": "#3e1a0b",
    "outline-variant": "#ded6c8",
    "on-surface-variant": "#5e554a",
    "on-primary": "#fdfbf7",
    "outline": "#7b7266",
    "surface-bright": "#fdfbf7",
    "on-error": "#fdfbf7",
    "primary-fixed-dim": "#c4d9cb",
    "surface-container-lowest": "#fdfbf7",
    "tertiary-container": "#8a3f20",
    "error": "#b3362c",
    "error-container": "#f8e3e1",
    "inverse-primary": "#a9c7b5",
    "on-secondary-fixed-variant": "#1f4b36",
    "on-secondary": "#fdfbf7",
    "primary-container": "#1b3b2b",
    "inverse-surface": "#1b2a22"
  },
  "borderRadius": {
    "DEFAULT": "0.25rem",
    "lg": "0.5rem",
    "xl": "0.75rem",
    "full": "9999px"
  },
  "spacing": {
    "space-xl": "2rem",
    "space-xs": "0.25rem",
    "space-md": "1rem",
    "gutter": "1rem",
    "space-sm": "0.5rem",
    "margin": "1.25rem",
    "space-lg": "1.5rem"
  },
  "fontFamily": {
    "headline-xl": [
      "Plus Jakarta Sans"
    ],
    "headline-sm": [
      "Plus Jakarta Sans"
    ],
    "body-sm": [
      "Plus Jakarta Sans"
    ],
    "headline-lg": [
      "Plus Jakarta Sans"
    ],
    "body-md": [
      "Plus Jakarta Sans"
    ],
    "label-sm": [
      "Plus Jakarta Sans"
    ],
    "label-lg": [
      "Plus Jakarta Sans"
    ],
    "body-lg": [
      "Plus Jakarta Sans"
    ],
    "headline-md": [
      "Plus Jakarta Sans"
    ],
    "label-md": [
      "Plus Jakarta Sans"
    ],
    "sans": [
      "Plus Jakarta Sans",
      "system-ui",
      "sans-serif"
    ]
  },
  "fontSize": {
    "headline-xl": [
      "32px",
      {
        "lineHeight": "40px",
        "letterSpacing": "-0.02em",
        "fontWeight": "700"
      }
    ],
    "headline-sm": [
      "18px",
      {
        "lineHeight": "24px",
        "fontWeight": "600"
      }
    ],
    "body-sm": [
      "12px",
      {
        "lineHeight": "18px",
        "fontWeight": "400"
      }
    ],
    "headline-lg": [
      "26px",
      {
        "lineHeight": "34px",
        "letterSpacing": "-0.015em",
        "fontWeight": "700"
      }
    ],
    "body-md": [
      "14px",
      {
        "lineHeight": "20px",
        "fontWeight": "400"
      }
    ],
    "label-sm": [
      "11px",
      {
        "lineHeight": "14px",
        "letterSpacing": "0.03em",
        "fontWeight": "600"
      }
    ],
    "label-lg": [
      "14px",
      {
        "lineHeight": "20px",
        "letterSpacing": "0.01em",
        "fontWeight": "600"
      }
    ],
    "body-lg": [
      "16px",
      {
        "lineHeight": "24px",
        "fontWeight": "400"
      }
    ],
    "headline-md": [
      "20px",
      {
        "lineHeight": "28px",
        "letterSpacing": "-0.01em",
        "fontWeight": "600"
      }
    ],
    "label-md": [
      "12px",
      {
        "lineHeight": "16px",
        "letterSpacing": "0.02em",
        "fontWeight": "600"
      }
    ]
  }
} },
  plugins: [],
}
