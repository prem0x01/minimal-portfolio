<script>
  import WorkList from "$lib/components/WorkList.svelte";
  import ProjectList from "$lib/components/ProjectList.svelte";
  import Seo from "$lib/components/Seo.svelte";
</script>

<Seo
  title="Work · Prem Mankar"
  description="Case studies of fintech infrastructure Prem Mankar designed and built, and his open-source projects in Go."
/>

<section class="wrap">
  <h1 class="page-title">Work</h1>
  <p class="intro">
    Case studies of systems I worked on as a backend engineer at Droadmap, an early-stage fintech.
    The code is private, so these focus on the problem, the design and the trade-offs.
  </p>
  <WorkList />

  <h2 class="section">Open source</h2>
  <ProjectList />
</section>

<style>
  .page-title {
    font-size: 1.8rem;
    margin: 0 0 0.75rem;
  }

  .intro {
    color: var(--muted);
    margin: 0 0 2.5rem;
  }

  .section {
    font-size: 0.8rem;
    text-transform: uppercase;
    letter-spacing: 0.12em;
    color: var(--muted);
    margin: 3.5rem 0 1.25rem;
  }
</style>
