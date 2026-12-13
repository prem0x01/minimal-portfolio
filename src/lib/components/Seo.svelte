<script lang="ts">
  import { page } from "$app/stores";
  import { SITE_URL, SITE_NAME, SITE_DESCRIPTION } from "$lib/site";

  export let title: string;
  export let description: string = SITE_DESCRIPTION;
  export let type: "website" | "article" = "website";

  $: url = SITE_URL + $page.url.pathname;
  const image = `${SITE_URL}/og.png`;
</script>

<svelte:head>
  <title>{title}</title>
  <meta name="description" content={description} />
  <link rel="canonical" href={url} />
  <meta property="og:site_name" content={SITE_NAME} />
  <meta property="og:type" content={type} />
  <meta property="og:title" content={title} />
  <meta property="og:description" content={description} />
  <meta property="og:url" content={url} />
  <meta property="og:image" content={image} />
  <meta property="og:image:width" content="1200" />
  <meta property="og:image:height" content="630" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content={title} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={image} />
</svelte:head>
