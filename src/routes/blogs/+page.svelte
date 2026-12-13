<script lang="ts">
    import { formatDate } from "$lib/utils/blog";
    import Seo from "$lib/components/Seo.svelte";
    import type { PageData } from "./$types";

    export let data: PageData;
</script>

<Seo title="Writing · Prem Mankar" description="Notes and articles by Prem Mankar on Go and backend systems." />

<section class="wrap">
    <h1 class="page-title">Writing</h1>
    <p class="intro">
        Notes on Go and backend systems. For longer write-ups of production systems, see <a href="/work">Work</a>.
    </p>

    {#if data.posts.length > 0}
        <ul class="posts">
            {#each data.posts as post}
                <li>
                    <span class="meta">{formatDate(post.date)}</span>
                    <div>
                        <a href={`/blogs/${post.slug}`} class="title">{post.title}</a>
                        <p class="desc">{post.description}</p>
                    </div>
                </li>
            {/each}
        </ul>
    {:else}
        <p class="intro">Nothing published yet.</p>
    {/if}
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

    .posts {
        list-style: none;
        margin: 0;
        padding: 0;
        display: grid;
        gap: 1.5rem;
    }

    .posts li {
        display: grid;
        grid-template-columns: 9.5rem 1fr;
        gap: 1rem;
        align-items: baseline;
    }

    .title {
        font-family: var(--font-ui);
        font-weight: 600;
    }

    .desc {
        margin: 0.3rem 0 0;
        color: var(--muted);
        font-size: 1rem;
    }

    @media (max-width: 560px) {
        .posts li {
            grid-template-columns: 1fr;
            gap: 0.2rem;
        }
    }
</style>
