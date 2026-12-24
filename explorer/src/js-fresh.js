/* When the app is rewritten while someone has it open, the page they see is
   the new one but the code still running is the old. This is the first script
   of the page, so on an ordinary load nothing has started yet; if the app has,
   it was put here by such a rewrite, and the page opens itself again. */
if (window.DPD) location.reload();
