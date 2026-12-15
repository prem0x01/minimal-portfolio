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
    <h1 class="visually-hidden">Prem Mankar</h1>
    <p>Hi, I'm Prem. I'm a backend engineer, and I write Go.</p>
    <p>
      I like the parts of software most people never see: databases, infrastructure and security. I'm as
      curious about how systems break as how they're built.
    </p>
    <p>
      On the side I build open-source tools, like <a href="/projects/costblame">costblame</a>, which tells you
      which deploy blew up your cloud bill. I also <a href="/blogs">write</a> about what I learn.
    </p>
    <p>
      I work at <strong>Droadmap</strong>, an early-stage fintech. I helped build a
      <a href="/work/multi-region-byoc">platform that runs inside customers' own AWS accounts</a>, and
      <a href="/work/clickhouse-under-10ms">cut our slowest queries</a> from 500 ms to under 10 ms.
    </p>
    <p class="links">
      <a href="#work"><strong>See my work ↓</strong></a> ·
      <a href="/Prem-Mankar-Resume.pdf" target="_blank" rel="noopener">Résumé (PDF)</a> ·
      <a href="https://github.com/prem0x01" target="_blank" rel="noopener noreferrer">GitHub</a> ·
      <a href="https://linkedin.com/in/prem0x01" target="_blank" rel="noopener noreferrer">LinkedIn</a> ·
      <a href="mailto:mankars130@gmail.com">Email</a>
    </p>
  </div>
</section>

<section class="wrap block" id="work">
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

  .visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip: rect(0 0 0 0);
    white-space: nowrap;
  }

  h1 {
    font-size: 1.9rem;
    margin: 0 0 1rem;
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
