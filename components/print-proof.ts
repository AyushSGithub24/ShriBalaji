export const palettes = [
  ["Midnight", "#12253e", "#e2b973", "#fff9ee"],
  ["Botanical", "#143e34", "#efd398", "#fffcf0"],
  ["Terracotta", "#a03b27", "#f8c993", "#fffaf1"],
  ["Indigo", "#362878", "#c3b5ff", "#ffffff"],
];
export const textFields = {
  certificate: [
    "Recipient",
    "Award title",
    "Organisation",
    "Achievement",
    "Date",
    "Signatory",
  ],
  cards: ["Full name", "Role", "Business", "Phone", "Email", "Website"],
  banner: ["Headline", "Supporting line", "Event or brand", "Details"],
  sign: ["Business name", "Tagline", "Contact line"],
};
export const samples = {
  certificate: [
    "Ananya Mehta",
    "Certificate of Excellence",
    "NOVA ACADEMY",
    "For outstanding achievement in design",
    "12 January 2027",
    "Programme Director",
  ],
  cards: [
    "Riya Kapoor",
    "Creative Director",
    "FORMA",
    "+91 98765 43210",
    "riya@example.com",
    "forma.example.com",
  ],
  banner: [
    "THE WINTER EDIT",
    "Up to 40% off selected pieces",
    "NORTH STUDIO",
    "10 – 14 January   /   New Delhi",
  ],
  sign: ["OLIVE", "BAKERY & CAFÉ", "EST. 2018"],
};
export function drawProof(
  canvas: HTMLCanvasElement,
  kind: keyof typeof samples,
  words: string[],
  theme: number,
  ratio: number,
  logo: HTMLImageElement | null,
) {
  const c = canvas.getContext("2d")!;
  const w = (canvas.width = Math.round(1800 * Math.min(1, ratio))),
    h = (canvas.height = Math.round(1800 / Math.max(1, ratio)));
  const u = Math.min(w, h),
    [, ink, gold, paper] = palettes[theme];
  const rect = (x: number, y: number, a: number, b: number, color: string) => {
    c.fillStyle = color;
    c.fillRect(x * w, y * h, a * w, b * h);
  };
  function border(d: number, t: number, color: string) {
    c.strokeStyle = color;
    c.lineWidth = t * u;
    c.strokeRect(d * u, d * u, w - 2 * d * u, h - 2 * d * u);
  }
  function type(
    text: string,
    x: number,
    y: number,
    width: number,
    height: number,
    color: string,
    font = "600",
    face = "Arial",
    align: CanvasTextAlign = "center",
  ) {
    if (!text) return;
    c.textAlign = align;
    c.textBaseline = "middle";
    c.fillStyle = color;
    c.font = font + " " + height * h + "px " + face;
    const measured = c.measureText(text).width;
    if (measured > width * w)
      c.font = font + " " + (height * h * width * w) / measured + "px " + face;
    c.fillText(text, x * w, y * h, width * w);
  }
  function mark(x: number, y: number, size: number, col: string) {
    const r = u * size;
    if (logo) {
      const k = r / Math.max(logo.naturalWidth, logo.naturalHeight);
      const a = logo.naturalWidth * k,
        b = logo.naturalHeight * k;
      c.drawImage(logo, w * x - a / 2, h * y - b / 2, a, b);
      return;
    }
    c.save();
    c.translate(w * x, h * y);
    c.strokeStyle = col;
    c.lineWidth = 0.035 * r;
    for (let i = 0; i < 8; i++) {
      c.rotate(Math.PI / 4);
      c.strokeRect(-r * 0.13, -r * 0.48, r * 0.26, r * 0.4);
    }
    c.restore();
  }
  const [a, b, d, e, f, g] = words;
  rect(0, 0, 1, 1, ink);
  if (kind === "certificate") {
    rect(0.018, 0.025, 0.964, 0.95, paper);
    border(0.046, 0.003, "#b28c49");
    border(0.055, 0.001, ink);
    for (const x of [0, w])
      for (const y of [0, h]) {
        c.save();
        c.translate(x, y);
        c.scale(x ? -1 : 1, y ? -1 : 1);
        for (const [l, col] of [
          [0.23, ink],
          [0.16, gold],
          [0.13, ink],
        ] as const) {
          c.fillStyle = col;
          c.beginPath();
          c.moveTo(0, 0);
          c.lineTo(u * l, 0);
          c.lineTo(0, u * l);
          c.fill();
        }
        c.restore();
      }
    mark(0.5, 0.141, 0.13, ink);
    type(d, 0.5, 0.243, 0.7, 0.027, ink);
    type(b, 0.5, 0.337, 0.8, 0.072, ink, "normal", "Georgia");
    type("P R E S E N T E D   T O", 0.5, 0.43, 0.5, 0.019, "#946f2b");
    type(a, 0.5, 0.525, 0.78, 0.086, ink, "italic", "Georgia");
    rect(0.23, 0.591, 0.54, 0.0016, "#b28c49");
    type(e, 0.5, 0.65, 0.78, 0.031, ink, "normal", "Georgia");
    type(f, 0.235, 0.801, 0.275, 0.028, ink);
    type(g, 0.765, 0.801, 0.275, 0.028, ink);
    for (const x of [0.235, 0.765]) rect(x - 0.13, 0.835, 0.26, 0.0016, ink);
    type("DATE", 0.235, 0.87, 0.24, 0.017, ink);
    type("SIGNATURE", 0.765, 0.87, 0.24, 0.017, ink);
    c.fillStyle = "#ba914e";
    c.beginPath();
    c.arc(w * 0.5, h * 0.81, h * 0.082, 0, Math.PI * 2);
    c.fill();
    mark(0.5, 0.81, 0.12, paper);
  } else if (kind === "cards") {
    rect(0.4, 0, 0.6, 1, paper);
    rect(0.39, 0, 0.01, 1, gold);
    mark(0.198, 0.4, 0.31, gold);
    type(d, 0.198, 0.651, 0.32, 0.059, gold, "normal", "Georgia");
    type(a, 0.46, 0.22, 0.49, 0.09, ink, "normal", "Georgia", "left");
    type(b, 0.46, 0.33, 0.47, 0.041, ink, "600", "Arial", "left");
    rect(0.46, 0.445, 0.12, 0.008, "#b28c49");
    [e, f, g].forEach((line, i) =>
      type(
        line,
        0.46,
        0.56 + 0.115 * i,
        0.49,
        0.043,
        ink,
        "normal",
        "Arial",
        "left",
      ),
    );
  } else if (kind === "banner") {
    for (let i = 0; i < 7; i++) {
      c.strokeStyle = gold;
      c.lineWidth = u * 0.005;
      c.beginPath();
      c.arc(w * 1.08, h * 0.9, u * (0.36 + 0.06 * i), 0, Math.PI * 2);
      c.stroke();
    }
    rect(0, 0.94, 1, 0.06, gold);
    mark(0.14, 0.189, 0.18, gold);
    type(d, 0.23, 0.19, 0.66, 0.052, gold, "bold", "Arial", "left");
    type(a, 0.07, 0.435, 0.86, 0.171, paper, "bold", "Arial", "left");
    type(b, 0.07, 0.63, 0.72, 0.079, paper, "normal", "Georgia", "left");
    type(e, 0.07, 0.81, 0.66, 0.046, gold, "600", "Arial", "left");
  } else {
    border(0.038, 0.009, gold);
    border(0.071, 0.002, gold);
    if (ratio > 1.2) {
      mark(0.19, 0.5, 0.49, gold);
      rect(0.33, 0.22, 0.001, 0.56, gold);
      type(a, 0.637, 0.392, 0.52, 0.27, paper, "normal", "Georgia");
      type(b, 0.637, 0.632, 0.51, 0.075, gold);
      type(d, 0.637, 0.764, 0.46, 0.046, paper);
    } else {
      mark(0.5, 0.22, 0.24, gold);
      type(a, 0.5, 0.478, 0.78, 0.13, paper, "normal", "Georgia");
      type(b, 0.5, 0.65, 0.74, 0.06, gold);
      type(d, 0.5, 0.8, 0.71, 0.04, paper);
    }
  }
}
