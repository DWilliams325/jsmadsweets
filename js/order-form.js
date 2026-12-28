document.addEventListener('DOMContentLoaded', function () {
  var params = new URLSearchParams(window.location.search);
  var item = params.get('item');
  var itemSelect = document.getElementById('item-type');

  if (item && itemSelect) {
    for (var i = 0; i < itemSelect.options.length; i++) {
      if (itemSelect.options[i].value.toLowerCase() === item.toLowerCase()) {
        itemSelect.value = itemSelect.options[i].value;
        break;
      }
    }
  }

  // Shows the exact item picked on the shop page. A disabled field isn't submitted.
  // Flavor is optional then, because the item name usually says it.
  function setProduct(name) {
    var productInput = document.getElementById('product');
    var flavorInput = document.getElementById('flavor');
    if (!productInput || !flavorInput) return;
    productInput.value = name;
    productInput.disabled = !name;
    document.getElementById('product-group').hidden = !name;
    flavorInput.required = !name;
    document.getElementById('flavor-optional').hidden = !name;
    flavorInput.placeholder = name ? 'Any flavor changes or requests' : flavorPlaceholder;
  }

  var flavorPlaceholder = document.getElementById('flavor') ? document.getElementById('flavor').placeholder : '';
  setProduct(params.get('product') || '');

  var dateInput = document.getElementById('needed-by');
  if (dateInput) {
    dateInput.min = new Date().toISOString().split('T')[0];
  }

  var form = document.getElementById('order-form');
  var messagesEl = document.getElementById('order-form-messages');
  var statusEl = document.getElementById('order-form-status');
  var errorEl = document.getElementById('order-form-error');
  if (!form) return;

  // Progress and success go in the polite status region, failures in the alert region.
  function showMessage(text, type) {
    statusEl.textContent = type === 'error' ? '' : text;
    errorEl.textContent = type === 'error' ? text : '';
    messagesEl.className = 'form-status' + (type ? ' ' + type : '');
  }

  function errorText(field) {
    if (field.validity.valueMissing) return field.dataset.error;
    if (field.validity.typeMismatch) return 'Enter an email address like name@example.com.';
    if (field.validity.rangeUnderflow) return 'Choose a later date.';
    return field.validationMessage;
  }

  // Shows or clears the message under a field and links it to the field for screen readers.
  function checkField(field) {
    var errorId = field.id + '-error';
    var error = document.getElementById(errorId);
    if (field.validity.valid) {
      if (error) error.remove();
      field.removeAttribute('aria-invalid');
      field.removeAttribute('aria-describedby');
      return true;
    }
    if (!error) {
      error = document.createElement('p');
      error.id = errorId;
      error.className = 'field-error';
      field.insertAdjacentElement('afterend', error);
    }
    error.textContent = errorText(field);
    field.setAttribute('aria-invalid', 'true');
    field.setAttribute('aria-describedby', errorId);
    return false;
  }

  // The browser's own pop-up messages disappear after a few seconds, so show lasting ones instead.
  form.noValidate = true;
  var checkedFields = Array.from(form.querySelectorAll('[data-error]'));
  checkedFields.forEach(function (field) {
    field.addEventListener('input', function () {
      if (field.hasAttribute('aria-invalid')) checkField(field);
    });
  });

  var sending = false;

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (sending) return;

    var invalid = checkedFields.filter(function (field) { return !checkField(field); });
    if (invalid.length) {
      showMessage('Please fix the highlighted fields and submit again.', 'error');
      invalid[0].focus();
      return;
    }

    // Not disabled while sending, because that would drop keyboard focus.
    var submitBtn = form.querySelector('button[type="submit"]');
    sending = true;
    submitBtn.setAttribute('aria-disabled', 'true');
    showMessage('Sending your order...');

    fetch(form.action, {
      method: 'POST',
      body: new FormData(form),
      headers: { 'Accept': 'application/json' }
    })
      .then(function (response) {
        if (response.ok) {
          form.reset();
          setProduct('');
          showMessage("Thanks! Your order request has been sent — we'll be in touch soon to confirm details.", 'success');
        } else {
          return response.json().then(function (data) {
            var message = (data && data.errors)
              ? data.errors.map(function (err) { return err.message; }).join(', ')
              : 'Something went wrong.';
            throw new Error(message);
          });
        }
      })
      .catch(function () {
        showMessage('Sorry, something went wrong sending your order. Please email us directly at JsMADSweets@gmail.com.', 'error');
      })
      .finally(function () {
        sending = false;
        submitBtn.removeAttribute('aria-disabled');
      });
  });
});
