document.addEventListener('DOMContentLoaded', function () {
  // Each price holds its fallback text in index.html, so it stays readable if Square is down.
  var priceEls = document.querySelectorAll('[data-price-for]');
  if (!priceEls.length) return;

  // Large orders and wedding orders would stretch the ranges far past a typical order.
  var leftOut = /wholesale|bulk|wedding/i;

  // Which Square prices count for each card, going by "item name + size name".
  // If items are renamed in Square so that none match, the card shows its fallback text.
  var rules = {
    // Plain "cake" would also match add-ons, cake pops and mini bundts.
    Cake: function (label) { return /specialty cake/i.test(label); },
    // These two cards say "sold by the dozen", so only 12-packs count.
    Cookies: function (label) { return /cookie/i.test(label) && /\b12(?!\d)/.test(label); },
    Cupcakes: function (label) { return /cupcake/i.test(label) && /\b12(?!\d)/.test(label); },
    // A single brownie up to a dozen.
    Brownies: function (label) {
      var count = label.match(/(\d+)\s*(ct|qty)/i);
      return /brownie/i.test(label) && (!count || Number(count[1]) <= 12);
    }
  };

  function pricesFor(items, counts) {
    var prices = [];
    items.forEach(function (item) {
      item.variations.forEach(function (variation) {
        var label = item.name + ' ' + variation.name;
        if (variation.price > 0 && !leftOut.test(label) && counts(label)) prices.push(variation.price);
      });
    });
    return prices;
  }

  function format(price) {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(price);
  }

  fetch('/api/prices')
    .then(function (response) {
      if (!response.ok) throw new Error('Prices request failed: ' + response.status);
      return response.json();
    })
    .then(function (data) {
      priceEls.forEach(function (el) {
        var prices = pricesFor(data.items, rules[el.dataset.priceFor]);
        if (!prices.length) return;
        var low = Math.min.apply(null, prices);
        var high = Math.max.apply(null, prices);
        el.textContent = low === high ? format(low) : format(low) + ' \u2013 ' + format(high);
      });
    })
    .catch(function (error) { console.error(error); });
});
