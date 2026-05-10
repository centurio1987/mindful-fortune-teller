// shims-vue.d.ts — type declarations for Vue SFC (.vue) files
// Allows TypeScript to recognize .vue imports without a dedicated type-aware bundler.
declare module "*.vue" {
  import type { DefineComponent } from "vue";
  const component: DefineComponent<Record<string, never>, Record<string, never>, unknown>;
  export default component;
}
