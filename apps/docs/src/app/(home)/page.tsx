// import { FooterLinks } from "@/components/footer-links";
// import { PackageBadges } from "@/components/package-badges";
import { siteConfig } from "@/lib/site";
import { CodeBlock, Pre } from "fumadocs-ui/components/codeblock";
import { Tab, Tabs } from "fumadocs-ui/components/tabs";
import Image from "next/image";
import Link from "next/link";

export default function Page() {
  return (
    <main className="flex flex-col justify-center flex-1 p-4 space-y-6">
      <h1 className="mx-auto mb-4 text-5xl font-bold">
        <Link href={"/"} className="inline-flex items-center gap-2">
          <Image
            src="/logo.png"
            alt={"logo"}
            className="size-16"
            width={64}
            height={64}
          />{" "}
          {siteConfig.name}
        </Link>
      </h1>

      {/* <section className="mx-auto space-y-3 text-center">
        <PackageBadges packageName="gill" />
      </section> */}

      <Tabs
        items={["npm", "pnpm", "yarn", "bun"]}
        className="w-full max-w-md mx-auto rounded-lg mb-10"
      >
        <Tab value="npm">
          <CodeBlock>
            <Pre>npm install @sendarcade/checkmate</Pre>
          </CodeBlock>
        </Tab>
        <Tab value="pnpm">
          <CodeBlock>
            <Pre>pnpm add @sendarcade/checkmate</Pre>
          </CodeBlock>
        </Tab>
        <Tab value="yarn">
          <CodeBlock>
            <Pre>yarn add @sendarcade/checkmate</Pre>
          </CodeBlock>
        </Tab>
        <Tab value="bun">
          <CodeBlock>
            <Pre>bun install @sendarcade/checkmate</Pre>
          </CodeBlock>
        </Tab>
      </Tabs>

      <Link
        href="/docs"
        className="inline-flex items-center justify-center gap-2 text-center link underline"
      >
        Read the quickstart guide
      </Link>

      {/* <FooterLinks /> */}
    </main>
  );
}
