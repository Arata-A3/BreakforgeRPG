# 絵の方向を決めるための見本

同じ中身（主人公 4 人・魔物 3 体・魔王・地図の一角）を、3 つの描き方で Gemini に描いてもらい、見比べて方向を決める。
1 つずつ Gemini に貼り、できた画像を `art/raw/` に下の名前で PNG で保存する（気に入らなければ何回か作り直してよい）。
方向が決まったら、このファイルは消して、sheets.json のプロンプトをその描き方に直す。

## A. 細かいドット絵

保存する名前: `art/raw/style_a.png`

```text
Create one image with aspect ratio 16:9. A character and monster lineup sheet for an original fantasy RPG, drawn as highly detailed late 16-bit era pixel art. Characters are about 48 pixels tall with 2.5-head chibi proportions, scaled up so each pixel is a crisp square. Rich hand-placed shading with 4 to 5 tones per color, warm light from the upper left, dark colored outlines (not pure black), careful dithering on large surfaces. No anti-aliasing, no blur, no text, no letters, no numbers.

Top row, standing side by side facing the viewer:
1. Meg, a cheerful village girl with short red hair, green tunic and a simple short sword.
2. Kona, a proud demon princess with long lavender hair, small curved horns, a dark violet dress and a spear.
3. Saiha, a confident female pirate boss with long red hair, a black tricorn hat with a skull mark, a red coat and a cutlass.
4. Kopami, a gentle saint with long blonde hair, a white and gold robe and a holy staff.

Middle row: a round blue slime, a scrawny green goblin with a club, a gray forest wolf, and on the right a large demon lord boss twice as tall as the others, with a horned crown, a purple cloak and glowing eyes.

Bottom: a wide strip of top-down map ground showing green meadow grass with flowers, a dirt road, a few round trees, a pond with ripples, and a small cobblestone village corner, all in the same pixel style.

Plain light gray background behind the characters.
```

## B. 手描き風のやわらかいイラスト

保存する名前: `art/raw/style_b.png`

```text
Create one image with aspect ratio 16:9. A character and monster lineup sheet for an original fantasy RPG, painted in a soft hand-drawn storybook style: gentle watercolor and gouache textures, soft warm lighting, light pencil-like outlines, cute 2.5-head chibi proportions, a cozy and slightly nostalgic mood. Not pixel art. No text, no letters, no numbers.

Top row, standing side by side facing the viewer:
1. Meg, a cheerful village girl with short red hair, green tunic and a simple short sword.
2. Kona, a proud demon princess with long lavender hair, small curved horns, a dark violet dress and a spear.
3. Saiha, a confident female pirate boss with long red hair, a black tricorn hat with a skull mark, a red coat and a cutlass.
4. Kopami, a gentle saint with long blonde hair, a white and gold robe and a holy staff.

Middle row: a round blue slime, a scrawny green goblin with a club, a gray forest wolf, and on the right a large demon lord boss twice as tall as the others, with a horned crown, a purple cloak and glowing eyes.

Bottom: a wide strip of top-down map ground showing green meadow grass with flowers, a dirt road, a few round trees, a pond with ripples, and a small cobblestone village corner, painted in the same soft style.

Plain light cream paper background behind the characters.
```

## C. くっきりしたアニメ調イラスト

保存する名前: `art/raw/style_c.png`

```text
Create one image with aspect ratio 16:9. A character and monster lineup sheet for an original fantasy RPG, drawn in a clean modern anime game style: crisp even line art, flat cel shading with one shadow tone and small highlights, bright saturated colors, cute 2.5-head chibi proportions, like polished mobile game sprites. Not pixel art. No text, no letters, no numbers.

Top row, standing side by side facing the viewer:
1. Meg, a cheerful village girl with short red hair, green tunic and a simple short sword.
2. Kona, a proud demon princess with long lavender hair, small curved horns, a dark violet dress and a spear.
3. Saiha, a confident female pirate boss with long red hair, a black tricorn hat with a skull mark, a red coat and a cutlass.
4. Kopami, a gentle saint with long blonde hair, a white and gold robe and a holy staff.

Middle row: a round blue slime, a scrawny green goblin with a club, a gray forest wolf, and on the right a large demon lord boss twice as tall as the others, with a horned crown, a purple cloak and glowing eyes.

Bottom: a wide strip of top-down map ground showing green meadow grass with flowers, a dirt road, a few round trees, a pond with ripples, and a small cobblestone village corner, in the same clean style.

Plain white background behind the characters.
```
