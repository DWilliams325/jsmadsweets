document.addEventListener('DOMContentLoaded', function () {
  var container = document.getElementById('shop-items');
  var jumpNav = document.getElementById('shop-jump');
  var statusEl = document.getElementById('shop-status');
  if (!container || !jumpNav || !statusEl) return;

  // Matches Square item names to the order form's item types. Cupcake must come before cake.
  var itemTypes = [
    { match: /cupcake/i, value: 'Cupcakes', image: 'images/jsmadz_cupcakes.png' },
    { match: /cake/i, value: 'Cake', image: 'images/jsmadz_cake.png' },
    { match: /cookie/i, value: 'Cookies', image: 'images/jsmadz_cookies.png' },
    { match: /brownie/i, value: 'Brownies', image: 'images/jsmadz_brownie.png' }
  ];

  // Page sections in display order. Items that match no type go in More Treats.
  var categories = [
    { id: 'cakes', title: 'Cakes', type: 'Cake' },
    { id: 'cupcakes', title: 'Cupcakes', type: 'Cupcakes' },
    { id: 'cookies', title: 'Cookies', type: 'Cookies' },
    { id: 'brownies', title: 'Brownies', type: 'Brownies' },
    { id: 'more-treats', title: 'More Treats', type: 'Other' }
  ];

  function findType(item) {
    return itemTypes.find(function (t) { return t.match.test(item.name); });
  }

  // Text always goes in through textContent, so catalog text can't inject HTML.
  function element(tag, className, text) {
    var el = document.createElement(tag);
    if (className) el.className = className;
    if (text) el.textContent = text;
    return el;
  }

  function formatPrice(variation) {
    if (variation.price === null) return 'Contact us for price';
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: variation.currency || 'USD'
    }).format(variation.price);
  }

  function buildPrices(variations) {
    if (variations.length < 2) {
      return element('p', 'price', variations.length ? formatPrice(variations[0]) : 'Contact us for price');
    }
    var list = element('ul', 'price-list');
    variations.forEach(function (variation) {
      var row = element('li');
      row.appendChild(element('span', '', variation.name));
      row.appendChild(element('span', 'price', formatPrice(variation)));
      list.appendChild(row);
    });
    return list;
  }

  function buildCard(item) {
    var type = findType(item);
    var card = element('div', 'card');

    var img = element('img');
    img.src = item.image || (type ? type.image : 'images/logo.png');
    // Stock photos don't show the actual item, so they're decorative.
    img.alt = item.image ? item.name + " by J's MAD Sweets" : '';
    img.loading = 'lazy';
    card.appendChild(img);

    var body = element('div', 'card-body');
    body.appendChild(element('h3', '', item.name));
    body.appendChild(buildPrices(item.variations));
    if (item.description) body.appendChild(element('p', '', item.description));

    var link = element('a', 'btn btn-outline', 'Order Now');
    link.appendChild(element('span', 'visually-hidden', ': ' + item.name));
    link.href = 'order.html?item=' + encodeURIComponent(type ? type.value : 'Other') +
      '&product=' + encodeURIComponent(item.name);
    body.appendChild(link);

    card.appendChild(body);
    return card;
  }

  // Categories with no items get no section and no link.
  function showCategories(items) {
    categories.forEach(function (category) {
      var matches = items.filter(function (item) {
        var type = findType(item);
        return (type ? type.value : 'Other') === category.type;
      });
      if (!matches.length) return;

      var section = element('section', 'shop-category');
      section.id = category.id;
      section.appendChild(element('h2', '', category.title));
      var grid = element('div', 'card-grid');
      matches.forEach(function (item) { grid.appendChild(buildCard(item)); });
      section.appendChild(grid);
      container.appendChild(section);

      var link = element('a', '', category.title);
      link.href = '#' + category.id;
      jumpNav.appendChild(link);
    });
    jumpNav.hidden = false;

    // Hidden visually, but still announced by screen readers.
    // This moves the page up, so it has to happen before scrolling to a section.
    statusEl.textContent = 'Menu loaded. Items: ' + items.length + '.';
    statusEl.className = 'visually-hidden';

    // The sections don't exist yet when the browser first handles a link like shop.html#cookies.
    var linked = categories.find(function (c) { return '#' + c.id === window.location.hash; });
    var target = linked && document.getElementById(linked.id);
    if (target) target.scrollIntoView();
  }

  fetch('/api/prices')
    .then(function (response) {
      if (!response.ok) throw new Error('Prices request failed: ' + response.status);
      return response.json();
    })
    .then(function (data) {
      if (!data.items.length) throw new Error('No items returned');
      showCategories(data.items);
    })
    .catch(function (error) {
      console.error(error);
      statusEl.textContent = "Sorry, we can't show our prices right now. Please ";
      var link = element('a', '', 'contact us');
      link.href = 'contact.html';
      statusEl.appendChild(link);
      statusEl.appendChild(document.createTextNode(' for current prices.'));
    });
});
