// Pega aquí la URL de implementación de Google Apps Script para activar los envíos.
const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyO3fmGvXkYpeJnak5j4oFPy3aB15TNK8Ag04w38laJ77HOh26DCV2UpYVd59pAi7yL/exec";

const form = document.querySelector("#client-form");
const personType = document.querySelector("#receptor_tipo_persona");
const representationSelect = document.querySelector("#receptor_representacion");
const representationCustom = document.querySelector("#representation-custom");
const representationCompany = document.querySelector("#representation-company");
const idType = document.querySelector("#receptor_id_tipo");
const policiesCheckbox = document.querySelector("#acepto_politicas");
const honeypot = document.querySelector("#website");
const submitButton = document.querySelector("#submit-button");
const formStatus = document.querySelector("#form-status");
const confirmation = document.querySelector("#confirmation");

const requiredFields = [
  "receptor_nombre",
  "receptor_tipo_persona",
  "receptor_id_numero",
  "receptor_domicilio",
  "receptor_correo",
  "receptor_telefono",
  "proyecto_nombre",
  "proyecto_descripcion",
  "fechas_solicitadas",
];

function updateRepresentationFields() {
  const isMoral = personType.value === "moral";
  representationSelect.hidden = isMoral;
  representationSelect.disabled = isMoral;
  representationCustom.hidden = isMoral || representationSelect.value !== "custom";
  representationCustom.disabled = representationCustom.hidden;
  representationCompany.hidden = !isMoral;
  representationCompany.disabled = !isMoral;
}

function valueOf(id) {
  return document.querySelector(`#${id}`).value.trim();
}

function representationValue() {
  if (personType.value === "moral") {
    const company = valueOf("representation-company");
    return company ? `en representación de ${company}` : "";
  }

  if (representationSelect.value === "custom") {
    return valueOf("representation-custom");
  }

  return representationSelect.value;
}

function idTypeValue() {
  return idType.value;
}

function errorElement(fieldId) {
  return document.querySelector(`#error-${fieldId}`);
}

function setFieldError(fieldId, message, input = document.querySelector(`#${fieldId}`)) {
  const error = errorElement(fieldId);
  if (error) {
    error.textContent = message;
  }
  if (input) {
    input.setAttribute("aria-invalid", "true");
  }
}

function clearFieldError(fieldId, input = document.querySelector(`#${fieldId}`)) {
  const error = errorElement(fieldId);
  if (error) {
    error.textContent = "";
  }
  if (fieldId === "receptor_representacion") {
    representationSelect.removeAttribute("aria-invalid");
    representationCustom.removeAttribute("aria-invalid");
    representationCompany.removeAttribute("aria-invalid");
  }
  if (input) {
    input.removeAttribute("aria-invalid");
  }
}

function validateForm() {
  const invalidFields = [];

  requiredFields.forEach((fieldId) => {
    clearFieldError(fieldId);
    if (!valueOf(fieldId)) {
      setFieldError(fieldId, "Este campo es obligatorio.");
      invalidFields.push(document.querySelector(`#${fieldId}`));
    }
  });

  clearFieldError("receptor_representacion", representationSelect);
  let representationInput = representationSelect;
  if (!representationValue()) {
    if (personType.value === "moral") {
      representationInput = representationCompany;
    } else if (representationSelect.value === "custom") {
      representationInput = representationCustom;
    }
    setFieldError("receptor_representacion", "Indica cómo debe aparecer la representación.", representationInput);
    invalidFields.push(representationInput);
  }

  clearFieldError("receptor_id_tipo", idType);
  const email = valueOf("receptor_correo");
  if (email && !document.querySelector("#receptor_correo").validity.valid) {
    setFieldError("receptor_correo", "Escribe un correo electrónico válido.");
    invalidFields.push(document.querySelector("#receptor_correo"));
  }

  const phoneInput = document.querySelector("#receptor_telefono");
  const phoneDigits = phoneInput.value.replace(/\D/g, "");
  if (valueOf("receptor_telefono") && phoneDigits.length !== 10) {
    setFieldError("receptor_telefono", "El teléfono debe tener exactamente 10 dígitos.");
    invalidFields.push(phoneInput);
  }

  clearFieldError("acepto_politicas", policiesCheckbox);
  if (!policiesCheckbox.checked) {
    setFieldError(
      "acepto_politicas",
      "Debes aceptar las políticas de depósito, puntualidad y cancelación para continuar.",
      policiesCheckbox
    );
    invalidFields.push(policiesCheckbox);
  }

  if (invalidFields.length > 0) {
    invalidFields[0].focus();
    return false;
  }

  return true;
}

function createPayload() {
  return {
    receptor_nombre: valueOf("receptor_nombre"),
    receptor_tipo_persona: personType.value,
    receptor_representacion: representationValue(),
    receptor_id_tipo: idTypeValue(),
    receptor_id_numero: valueOf("receptor_id_numero"),
    receptor_domicilio: valueOf("receptor_domicilio"),
    receptor_correo: valueOf("receptor_correo"),
    receptor_telefono: document.querySelector("#receptor_telefono").value.replace(/\D/g, ""),
    proyecto_nombre: valueOf("proyecto_nombre"),
    proyecto_descripcion: valueOf("proyecto_descripcion"),
    fechas_solicitadas: valueOf("fechas_solicitadas"),
    fecha_envio: new Date().toISOString(),
    action: "submit",
    acepto_politicas: policiesCheckbox.checked,
  };
}

function showConfirmation() {
  form.hidden = true;
  document.querySelector(".section-intro").hidden = true;
  confirmation.hidden = false;
  confirmation.focus();
}

personType.addEventListener("change", updateRepresentationFields);
representationSelect.addEventListener("change", updateRepresentationFields);
policiesCheckbox.addEventListener("change", () => {
  if (policiesCheckbox.checked) {
    clearFieldError("acepto_politicas", policiesCheckbox);
  }
});

form.addEventListener("input", (event) => {
  const field = event.target;
  if (field.matches("input, select, textarea")) {
    const fieldId = field.id === "representation-custom" || field.id === "representation-company"
      ? "receptor_representacion"
      : field.id;
    clearFieldError(fieldId, field);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();

  if (honeypot.value) {
    return;
  }

  formStatus.textContent = "";
  if (!validateForm()) {
    return;
  }

  const payload = createPayload();
  submitButton.disabled = true;
  submitButton.textContent = "Enviando…";

  try {
    if (!APPS_SCRIPT_URL) {
      console.log(payload);
      await new Promise((resolve) => window.setTimeout(resolve, 800));
    } else {
      const response = await fetch(APPS_SCRIPT_URL, {
        method: "POST",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        throw new Error(`El servidor respondió con el estado ${response.status}.`);
      }
    }

    showConfirmation();
  } catch (error) {
    console.error("No se pudieron enviar los datos del formulario.", error);
    formStatus.textContent = "No fue posible enviar tus datos. Verifica tu conexión e inténtalo de nuevo.";
    submitButton.disabled = false;
    submitButton.textContent = "Enviar datos";
  }
});

updateRepresentationFields();
