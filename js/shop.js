document.addEventListener('DOMContentLoaded', function () {
  var grid = document.getElementById('shop-items');
  var statusEl = document.getElementById('shop-status');
  if (!grid || !statusEl) return;

  // Matches Square item names to the order form's item types. Cupcake must come before cake.
  var itemTypes = [
    { match: /cupcake/i, value: 'Cupcakes', image: 'images/jsmadz_cupcakes.png' },
    { match: /cake/i, value: 'Cake', image: 'images/jsmadz_cake.png' },
    { match: /cookie/i, value: 'Cookies', image: 'images/jsmadz_cookies.png' },
    { match: /brownie/i, value: 'Brownies', image: 'images/jsmadz_brownie.png' }
  ];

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
    var type = itemTypes.find(function (t) { return t.match.test(item.name); });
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

  fetch('/api/prices')
    .then(function (response) {
      if (!response.ok) throw new Error('Prices request failed: ' + response.status);
      return response.json();
    })
    .then(function (data) {
      if (!data.items.length) throw new Error('No items returned');
      var cards = document.createDocumentFragment();
      data.items.forEach(function (item) { cards.appendChild(buildCard(item)); });
      grid.appendChild(cards);
      // Hidden visually, but still announced by screen readers.
      statusEl.textContent = 'Menu loaded. Items: ' + data.items.length + '.';
      statusEl.className = 'visually-hidden';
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
