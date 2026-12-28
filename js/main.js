document.addEventListener('DOMContentLoaded', function () {
  var toggle = document.querySelector('.nav-toggle');
  var links = document.querySelector('.nav-links');

  if (toggle && links) {
    var setOpen = function (isOpen) {
      links.classList.toggle('open', isOpen);
      toggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    };

    toggle.addEventListener('click', function () {
      setOpen(!links.classList.contains('open'));
    });

    links.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { setOpen(false); });
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && links.classList.contains('open')) {
        setOpen(false);
        toggle.focus();
      }
    });

    // Closes the menu once keyboard focus moves past it, so it doesn't cover the page.
    toggle.parentNode.addEventListener('focusout', function (e) {
      if (e.relatedTarget && !toggle.parentNode.contains(e.relatedTarget)) setOpen(false);
    });
  }
});
