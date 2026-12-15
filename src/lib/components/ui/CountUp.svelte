<script>
  import { Tween } from 'svelte/motion';
  import { cubicOut } from 'svelte/easing';

  /** Number that eases toward its value (and counts up from 0 on first render). */
  let { value = 0, format = (v) => String(Math.round(v)), duration = 800 } = $props();

  const reduce = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  // svelte-ignore state_referenced_locally
  const tween = new Tween(0, { duration: reduce ? 0 : duration, easing: cubicOut });

  $effect(() => {
    tween.target = Number.isFinite(value) ? value : 0;
  });
</script>

{format(tween.current)}
