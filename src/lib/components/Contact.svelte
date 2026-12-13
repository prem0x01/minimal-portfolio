<script>
  // FormSubmit form id (an alias for the inbox it delivers to).
  const formId = "f205c4c12cc1593baddb68a52d666ae9";
  // Plain form POST (used if JavaScript is off) vs. the JSON endpoint for fetch().
  const endpoint = `https://formsubmit.co/${formId}`;
  const ajaxEndpoint = `https://formsubmit.co/ajax/${formId}`;

  let name = "";
  let email = "";
  let message = "";
  let honey = "";
  let status = "idle";
  let errorDetail = "";

  async function handleSubmit(event) {
    event.preventDefault();
    if (honey) return; // filled only by bots
    status = "sending";
    errorDetail = "";
    try {
      const response = await fetch(ajaxEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          name,
          email,
          message,
          _subject: `Portfolio message from ${name}`,
          _replyto: email,
          _template: "table",
          _captcha: "false"
        })
      });
      const data = await response.json().catch(() => ({}));
      // FormSubmit answers 200 with success "false" (e.g. form not activated yet), so check the body too.
      if (!response.ok || String(data.success) !== "true") {
        throw new Error(data.message || `HTTP ${response.status}`);
      }
      status = "sent";
      name = "";
      email = "";
      message = "";
    } catch (e) {
      errorDetail = e instanceof Error ? e.message : "";
      status = "error";
    }
  }
</script>

<section class="wrap">
  <h1 class="page-title">Contact</h1>
  <p class="intro">
    The fastest way to reach me is email: <a href="mailto:mankars130@gmail.com">mankars130@gmail.com</a>.
    You can also leave a message here.
  </p>

  <form action={endpoint} method="POST" on:submit={handleSubmit}>
    <input type="hidden" name="_captcha" value="false" />
    <input type="text" name="_honey" bind:value={honey} class="honey" tabindex="-1" autocomplete="off" aria-hidden="true" />

    <label for="name">Name</label>
    <input id="name" name="name" type="text" autocomplete="name" bind:value={name} required />

    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" bind:value={email} required />

    <label for="message">Message</label>
    <textarea id="message" name="message" rows="6" bind:value={message} required></textarea>

    <button type="submit" disabled={status === "sending"}>
      {status === "sending" ? "Sending…" : "Send message"}
    </button>

    {#if status === "sent"}
      <p class="note" role="status">Thanks, your message was sent. I'll reply by email.</p>
    {:else if status === "error"}
      <p class="note error" role="alert">
        The message couldn't be sent{errorDetail ? ` (${errorDetail})` : ""}. Please email me directly at
        mankars130@gmail.com.
      </p>
    {/if}
  </form>
</section>

<style>
  .page-title {
    font-size: 1.8rem;
    margin: 0 0 0.75rem;
  }

  .intro {
    color: var(--muted);
    margin: 0 0 2rem;
  }

  form {
    display: grid;
    gap: 0.4rem;
    font-family: var(--font-ui);
    font-size: 0.95rem;
  }

  label {
    font-weight: 500;
    margin-top: 0.8rem;
  }

  input,
  textarea {
    font: inherit;
    color: var(--ink);
    background: var(--bg);
    border: 1px solid var(--rule);
    border-radius: 6px;
    padding: 0.6rem 0.75rem;
  }

  input:focus,
  textarea:focus {
    outline: 2px solid var(--accent);
    outline-offset: 1px;
    border-color: transparent;
  }

  button {
    justify-self: start;
    margin-top: 1.2rem;
    font: inherit;
    font-weight: 600;
    color: var(--bg);
    background: var(--ink);
    border: none;
    border-radius: 6px;
    padding: 0.6rem 1.2rem;
    cursor: pointer;
  }

  button:disabled {
    opacity: 0.6;
    cursor: default;
  }

  .honey {
    position: absolute;
    left: -9999px;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  .note {
    margin: 0.8rem 0 0;
  }

  .error {
    color: #b42318;
  }
</style>
