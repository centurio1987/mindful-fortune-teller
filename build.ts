import { createHash } from "node:crypto";
import { compileScript, compileStyleAsync, compileTemplate, parse } from "@vue/compiler-sfc";
import type { BunPlugin } from "bun";

const vuePlugin: BunPlugin = {
  name: "vue",
  setup(build) {
    build.onLoad({ filter: /\.vue$/ }, async ({ path: filePath }) => {
      const source = await Bun.file(filePath).text();
      const { descriptor, errors: parseErrors } = parse(source, { filename: filePath });

      if (parseErrors.length > 0) {
        return { errors: parseErrors.map((e) => ({ text: String(e) })) };
      }

      const id = createHash("md5").update(filePath).digest("hex").slice(0, 8);
      const hasScoped = descriptor.styles.some((s) => s.scoped);
      const scopeId = `data-v-${id}`;

      let output = "";

      if (descriptor.script || descriptor.scriptSetup) {
        const compiled = compileScript(descriptor, {
          id,
          // Inline template only for <script setup> — regular <script> handles it separately
          inlineTemplate: !!descriptor.scriptSetup && !!descriptor.template,
          templateOptions: descriptor.scriptSetup
            ? {
                scoped: hasScoped,
                id,
                compilerOptions: { scopeId: hasScoped ? scopeId : undefined },
              }
            : undefined,
        });
        // Rename the default export so we can append __scopeId / styles after it
        output = compiled.content.replace(/^export default /m, "const _sfc_main = ");
      } else {
        output = "const _sfc_main = {};\n";
      }

      // Compile template separately when using plain <script> (not setup)
      if (descriptor.template && !descriptor.scriptSetup) {
        const tpl = compileTemplate({
          source: descriptor.template.content,
          filename: filePath,
          id,
          scoped: hasScoped,
          compilerOptions: { scopeId: hasScoped ? scopeId : undefined },
        });
        output += `\n${tpl.code}`;
        output += "\n_sfc_main.render = render;";
      }

      if (hasScoped) {
        output += `\n_sfc_main.__scopeId = ${JSON.stringify(scopeId)};`;
      }

      // Inject <style> blocks as runtime style tags
      for (const style of descriptor.styles) {
        if (!style.content?.trim()) continue;
        const compiled = await compileStyleAsync({
          source: style.content,
          filename: filePath,
          id,
          scoped: !!style.scoped,
        });
        if (!compiled.errors.length) {
          output += `
;(() => {
  if (typeof document !== "undefined") {
    const el = document.createElement("style");
    el.textContent = ${JSON.stringify(compiled.code)};
    document.head.appendChild(el);
  }
})();`;
        }
      }

      output += "\nexport default _sfc_main;";

      return { contents: output, loader: "ts" };
    });
  },
};

const result = await Bun.build({
  entrypoints: ["apps/web/src/client.ts"],
  outdir: "dist/assets",
  target: "browser",
  splitting: false,
  plugins: [vuePlugin],
  define: {
    __VUE_OPTIONS_API__: "true",
    __VUE_PROD_DEVTOOLS__: "false",
    __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: "false",
  },
});

if (!result.success) {
  for (const msg of result.logs) console.error(msg);
  process.exit(1);
}

// Build script output is intentional; not application logging.
// biome-ignore lint/suspicious/noConsoleLog: build script output
console.log(`Built ${result.outputs.length} files`);
