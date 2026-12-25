# roboticsconcepts.dev

Robotics Concepts — part of the **Concepts** network ([concepts.run](https://concepts.run)).

## Authoring Content (MDX)

- **Articles & Tutorials:** Add `.mdx` files in `content/articles/`.
  ```mdx
  ---
  title: "Your Article Title"
  description: "One-sentence summary."
  date: "2026-12-24"
  label: "Subject Name"       # Automatically adds this subject to the top nav
  sublabel: "Subtopic Name"   # Optional nested dropdown item under the subject
  # Or multiple hierarchical labels:
  # labels: ["Subject/Subtopic", "Foundations"]
  ---

  Your MDX content here. You can use `<Callout>`, `<SandboxFrame>`, `<Figure>`, `<QuickCheck>`, or register custom components in `src/components/mdx-components.tsx`.
  ```
- **References:** Edit `content/references.mdx` to populate `/references`.

## Local Development

```bash
cd ../concepts-kit && npm install && npm run build
cd ../robotics-concepts-dev && npm install && npm run dev
```
