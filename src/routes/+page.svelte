<script lang="ts">
  import WorkList from "$lib/components/WorkList.svelte";
  import ProjectList from "$lib/components/ProjectList.svelte";
  import Seo from "$lib/components/Seo.svelte";
  import blogs from "../content/blogs/blogs.json";
  import { formatDate } from "$lib/utils/blog";

  const posts = blogs.filter((p) => p.published).slice(0, 5);
</script>

<Seo title="Prem Mankar · Backend Engineer" />

<section class="wrap intro">
  <div class="bio">
    <h1>Backend engineer building fintech infrastructure in Go.</h1>
    <p>
      I'm Prem. I work at <strong>Droadmap</strong>, an early-stage fintech, as one of four backend engineers.
      I worked on the platform's move to a multi-region architecture where enterprise customers run the product
      in their own AWS accounts and built its AWS provisioning, integrated six banks including JPMorgan, SVB and
      Banking Circle, and built the service that checks permissions on every API request.
    </p>
    <p>
      I care about systems that are fast and hard to misuse: analytics that answer in under 10 ms, secrets that
      never sit in plain text, and tenants that can never see each other's data. Outside work I build open-source
      tools in Go, most recently <a href="/projects/costblame">costblame</a>, which traces cloud cost spikes to
      the deploy that caused them.
    </p>
    <p class="links">
      <a href="/Prem-Mankar-Resume.pdf" target="_blank" rel="noopener">Résumé (PDF)</a> ·
      <a href="https://github.com/prem0x01" target="_blank" rel="noopener noreferrer">GitHub</a> ·
      <a href="https://linkedin.com/in/prem0x01" target="_blank" rel="noopener noreferrer">LinkedIn</a> ·
      <a href="mailto:mankars130@gmail.com">Email</a>
    </p>
  </div>
</section>

<section class="wrap block">
  <h2>Work</h2>
  <WorkList />
</section>

<section class="wrap block">
  <h2>Open source</h2>
  <ProjectList />
</section>

{#if posts.length}
  <section class="wrap block">
    <h2>Writing</h2>
    <ul class="plain">
      {#each posts as post}
        <li class="post">
          <span class="meta">{formatDate(post.date)}</span>
          <a href={`/blogs/${post.slug}`} class="item-title">{post.title}</a>
        </li>
      {/each}
    </ul>
    <p class="more"><a href="/blogs">All writing →</a></p>
  </section>
{/if}

<section class="wrap block">
  <h2>Stack</h2>
  <p class="stack">
    Go, SQL, TypeScript, Python · PostgreSQL, ClickHouse, ScyllaDB, YugabyteDB, Redis · Apache Pulsar, Kafka, NATS ·
    AWS, Kubernetes, Docker, Cloudflare Workers · SpiceDB, OAuth 2.0 / OIDC, HashiCorp Vault · KrakenD, APISIX ·
    OpenTelemetry
  </p>
</section>

<style>
  .intro {
    display: flex;
    gap: 2rem;
    align-items: flex-start;
  }

  .bio {
    flex: 1;
    min-width: 0;
  }

  h1 {
    font-size: 1.7rem;
    margin: 0 0 1.25rem;
  }

  .bio p {
    margin: 0 0 1rem;
  }

  .links {
    font-family: var(--font-ui);
    font-size: 0.95rem;
  }

  .block {
    margin-top: 3.5rem;
  }

  h2 {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--muted);
    margin: 0 0 1.25rem;
  }

  .plain {
    list-style: none;
    padding: 0;
    margin: 0;
    display: grid;
    gap: 1rem;
  }

  .item-title {
    font-family: var(--font-ui);
    font-weight: 600;
    font-size: 1.05rem;
    margin-right: 0.6rem;
  }

  .post {
    display: grid;
    grid-template-columns: 9.5rem 1fr;
    gap: 1rem;
    align-items: baseline;
  }

  .more {
    margin: 1.25rem 0 0;
    font-family: var(--font-ui);
    font-size: 0.95rem;
  }

  @media (max-width: 560px) {
    .post {
      grid-template-columns: 1fr;
      gap: 0.1rem;
    }
  }

  .stack {
    margin: 0;
    color: var(--muted);
    font-size: 1rem;
  }

</style>
