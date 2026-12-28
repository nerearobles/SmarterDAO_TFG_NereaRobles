const messages = {
  "La foto de perfil debe ser una imagen JPG o PNG":
    "Choose a JPG or PNG profile photo.",
  "La foto de perfil no puede superar 2 MB": "The profile photo must not exceed 2 MB.",
  "Selecciona una imagen JPG o PNG válida": "Choose a valid JPG or PNG image.",
  "La imagen de perfil está dañada":
    "The profile image is damaged. Choose another image.",
  "El contenido de la foto no corresponde a una imagen JPG o PNG válida":
    "The file is not a valid JPG or PNG image. Choose another image.",
  "La petición es demasiado grande":
    "The request is too large. Choose a smaller photo.",
  "Solo puedes editar borradores o propuestas con cambios solicitados":
    "You can only edit a draft or a proposal returned for changes.",
  "Credenciales incorrectas": "The email or password is incorrect.",
  "Este usuario no pertenece a ese tipo de cuenta":
    "This account belongs to a different role. Use the matching sign-in page.",
  "Ya existe un usuario con ese email":
    "An account already exists with this email. Try signing in instead.",
  "Email y contraseña son obligatorios": "Email and password are required.",
  "La contraseña debe tener al menos 8 caracteres y como máximo 72 bytes":
    "Use a password of at least 8 characters and at most 72 bytes.",
  "El nombre es obligatorio": "Name is required.",
  "El email es obligatorio": "Email is required.",
  "El nombre no puede estar vacío": "Name cannot be empty.",
  "Usuario no autenticado": "Your session has expired. Please sign in again.",
  "Token requerido": "Please sign in to continue.",
  "Token inválido o expirado": "Your session has expired. Please sign in again.",
  "Proyecto no encontrado": "The project could not be found.",
  "Usuario no encontrado": "The user could not be found.",
  "Hito no encontrado en este proyecto":
    "This milestone could not be found in the project.",
  "No tienes acceso a este proyecto":
    "Your account does not have access to this project.",
  "El proyecto ha cambiado. Recarga antes de continuar":
    "This project has changed in another session. Refresh before continuing.",
  "La propuesta ha cambiado. Recarga antes de continuar":
    "This proposal has changed in another session. Refresh before continuing.",
  "La entrega ha cambiado. Recarga antes de continuar":
    "This delivery has changed. Refresh before continuing.",
  "La asignación ha cambiado. Recarga antes de continuar":
    "This assignment has changed. Refresh before continuing.",
  "La entrega ya ha sido revisada":
    "This delivery has already been reviewed. Refresh to see the result.",
  "Esta acción no está disponible en el estado actual":
    "This action is no longer available. Refresh to see the current status.",
  "Selecciona una fecha de entrega futura": "Choose a future delivery date.",
  "Las fechas de entrega deben ser posteriores a hoy":
    "Every milestone delivery date must be after today.",
  "Añade al menos un objetivo antes de enviar":
    "Add at least one objective before submitting the proposal.",
  "Añade al menos un hito antes de enviar la planificación":
    "Add at least one milestone before submitting the plan.",
  "Cada hito necesita un título de hasta 200 caracteres":
    "Give every milestone a title of up to 200 characters.",
  "Cada hito necesita una descripción de hasta 10000 caracteres":
    "Give every milestone a description of up to 10,000 characters.",
  "El coste de cada hito debe ser positivo y tener como máximo dos decimales":
    "Each milestone needs a positive amount with at most two decimal places.",
  "Cada hito necesita una fecha de entrega válida":
    "Choose a valid delivery date for every milestone.",
  "Describe la entrega (hasta 10000 caracteres)":
    "Describe your delivery in up to 10,000 characters.",
  "Describe las correcciones solicitadas (hasta 10000 caracteres)":
    "Describe the requested corrections in up to 10,000 characters.",
  "Perfil actualizado correctamente": "Profile updated successfully.",
};

export function userMessage(message, status) {
  if (messages[message]) return messages[message];
  if (!status)
    return "Could not connect to the server. Check your connection and try again.";
  // Unknown server failures use consistent English guidance without raw internals.
  return (
    {
      400: "Check the form fields and try again.",
      401: "Please sign in again to continue.",
      403: "Your account cannot perform this action.",
      404: "The requested information could not be found.",
      409: "This information has changed or the action is no longer available. Refresh before trying again.",
    }[status] || "The request could not be completed. Please try again."
  );
}
