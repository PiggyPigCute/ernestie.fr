// Header : fond qui apparaît au scroll
  const header = document.getElementById('siteHeader');
  const onScroll = () => {
    if (window.scrollY > 40) header.classList.add('is-scrolled');
    else header.classList.remove('is-scrolled');
  };
  document.addEventListener('scroll', onScroll, { passive:true });
  onScroll();

  // Cartes : apparition au scroll
  const cards = document.querySelectorAll('.cards-card');
  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.2 });
    cards.forEach(card => io.observe(card));
  } else {
    cards.forEach(card => card.classList.add('is-visible'));
  }
