(() => {
  'use strict';
  const region = document.getElementById('daily-verse');
  if (!region) return;
  const text = document.getElementById('daily-verse-text');
  const reference = document.getElementById('daily-verse-reference');
  const slide = document.getElementById('verse-slide');
  const position = document.getElementById('verse-position');
  const pause = document.getElementById('verse-pause');
  const announcement = document.getElementById('verse-announcement');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const foundation = { text: 'We are therefore Christ’s ambassadors.', reference: '2 Corinthians 5:20 · NIV' };
  const readings = [
    { text: 'The LORD is my shepherd; I shall not want.', reference: 'Psalm 23:1 · KJV' },
    { text: 'God is our refuge and strength, a very present help in trouble.', reference: 'Psalm 46:1 · KJV' },
    { text: 'Thy word is a lamp unto my feet, and a light unto my path.', reference: 'Psalm 119:105 · KJV' },
    { text: 'Trust in the LORD with all thine heart; and lean not unto thine own understanding.', reference: 'Proverbs 3:5 · KJV' },
    { text: 'Ye are the light of the world. A city that is set on an hill cannot be hid.', reference: 'Matthew 5:14 · KJV' },
    { text: 'I can do all things through Christ which strengtheneth me.', reference: 'Philippians 4:13 · KJV' },
    { text: 'Rejoice evermore.', reference: '1 Thessalonians 5:16 · KJV' },
    { text: 'Pray without ceasing.', reference: '1 Thessalonians 5:17 · KJV' },
    { text: 'For we walk by faith, not by sight:', reference: '2 Corinthians 5:7 · KJV' },
    { text: 'Let all your things be done with charity.', reference: '1 Corinthians 16:14 · KJV' },
    { text: 'This is the day which the LORD hath made; we will rejoice and be glad in it.', reference: 'Psalm 118:24 · KJV' },
    { text: 'The LORD shall fight for you, and ye shall hold your peace.', reference: 'Exodus 14:14 · KJV' }
  ];
  const dayNumber = () => {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Dubai', year: 'numeric', month: 'numeric', day: 'numeric' }).formatToParts(new Date());
    const value = type => Number(parts.find(p => p.type === type).value);
    return Math.floor(Date.UTC(value('year'), value('month') - 1, value('day')) / 86400000);
  };
  let day = dayNumber();
  let daily = null;
  const slidesForDay = () => {
    const selected = [foundation];
    if (daily) selected.push(daily);
    for (let offset = 0; selected.length < 4 && offset < readings.length; offset++) {
      const verse = readings[(day + offset) % readings.length];
      if (!selected.some(item => item.reference.split(' · ')[0] === verse.reference.split(' · ')[0])) selected.push(verse);
    }
    return selected;
  };
  let verses = slidesForDay();
  let index = 0, timer = null, transition = null, inView = true, hovered = false, focused = false;
  let paused = motion.matches;
  function paint(manual) {
    text.textContent = verses[index].text;
    reference.textContent = verses[index].reference;
    position.textContent = `${index + 1} / ${verses.length}`;
    slide.setAttribute('aria-label', `${index + 1} of ${verses.length}`);
    slide.classList.remove('is-changing');
    if (manual) announcement.textContent = `${verses[index].text} ${verses[index].reference}`;
  }
  function move(amount, manual = false) {
    clearTimeout(transition);
    index = (index + amount + verses.length) % verses.length;
    if (motion.matches) paint(manual);
    else {
      slide.classList.add('is-changing');
      transition = setTimeout(() => paint(manual), 220);
    }
    schedule();
  }
  function schedule() {
    clearTimeout(timer);
    if (!paused && !document.hidden && inView && !hovered && !focused) timer = setTimeout(() => move(1), 10000);
  }
  function syncPauseButton() {
    pause.setAttribute('aria-label', paused ? 'Play verse slideshow' : 'Pause verse slideshow');
    pause.innerHTML = paused
      ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m9 5 10 7-10 7Z"/></svg>'
      : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6v12M15 6v12"/></svg>';
  }
  document.getElementById('verse-previous').addEventListener('click', () => move(-1, true));
  document.getElementById('verse-next').addEventListener('click', () => move(1, true));
  pause.addEventListener('click', () => { paused = !paused; syncPauseButton(); schedule(); });
  region.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
      event.preventDefault(); move(event.key === 'ArrowRight' ? 1 : -1, true);
    }
  });
  region.addEventListener('pointerenter', event => { if (event.pointerType === 'mouse') { hovered = true; schedule(); } });
  region.addEventListener('pointerleave', () => { hovered = false; schedule(); });
  region.addEventListener('focusin', () => { focused = true; schedule(); });
  region.addEventListener('focusout', event => { focused = region.contains(event.relatedTarget); schedule(); });
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(entries => { inView = entries[0].isIntersecting; schedule(); }, { threshold: 0.1 }).observe(region);
  }
  motion.addEventListener?.('change', event => { if (event.matches) { paused = true; syncPauseButton(); schedule(); } });
  // Keep the church's foundational Scripture first; refresh the other readings daily in Dubai time.
  let request = null, requestTimeout = null, lastLoad = 0;
  const plain = value => new DOMParser().parseFromString(String(value || ''), 'text/html').body.textContent.trim().replace(/^[“”"]+|[“”"]+$/g, '');
  function cleanup() { clearTimeout(requestTimeout); request?.remove(); request = null; }
  window.apostlesDailyVerse = payload => {
    const verse = payload?.votd;
    cleanup();
    if (!verse || verse.version_id !== 'NIV' || !verse.text || !verse.reference) return;
    const dailyText = plain(verse.text), dailyReference = plain(verse.reference);
    if (!dailyText || dailyText.length > 1800 || !dailyReference || dailyReference.length > 150) return;
    daily = { text: dailyText, reference: dailyReference + ' · NIV' };
    verses = slidesForDay();
    // Updating the feed must never replace the foundational verse the visitor is reading.
    if (index === 1) paint(false);
  };
  function load() {
    const today = dayNumber();
    if (today !== day) { day = today; daily = null; verses = slidesForDay(); paint(false); }
    lastLoad = Date.now(); cleanup();
    request = document.createElement('script');
    request.src = 'https://www.biblegateway.com/votd/get/?format=json&version=NIV&callback=apostlesDailyVerse&_=' + Math.floor(Date.now() / 3600000);
    request.async = true; request.onerror = cleanup; document.head.append(request);
    requestTimeout = setTimeout(cleanup, 10000);
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - lastLoad > 1800000) load(); schedule(); });
  window.addEventListener('pagehide', () => { clearTimeout(timer); clearTimeout(transition); cleanup(); });
  window.addEventListener('pageshow', () => { schedule(); if (dayNumber() !== day) load(); });
  syncPauseButton(); paint(false); schedule(); load(); setInterval(load, 3600000);
  setInterval(() => { if (dayNumber() !== day) load(); }, 60000);
})();
