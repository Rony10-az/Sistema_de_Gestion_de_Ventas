export const erroresHttp = {
  400: ['Solicitud inválida', 'Revisa los datos enviados e inténtalo de nuevo.'],
  401: ['Inicia sesión para continuar', 'Necesitas una sesión activa para abrir esta sección.'],
  403: ['No tienes acceso a esta sección', 'Tu rol actual no tiene permiso para abrirla.'],
  404: ['Página no encontrada', 'Revisa la dirección o usa uno de los accesos para volver.'],
  405: ['Acción no permitida', 'La dirección existe, pero no admite la acción solicitada.'],
  406: ['Formato de respuesta no disponible', 'El servidor no puede devolver el contenido en el formato solicitado.'],
  408: ['La solicitud tardó demasiado', 'Comprueba tu conexión y vuelve a intentarlo.'],
  409: ['Los datos entraron en conflicto', 'Actualiza la información y comprueba si ya se registró el cambio.'],
  410: ['Contenido retirado', 'La página se eliminó de forma permanente.'],
  415: ['Formato de archivo no admitido', 'Selecciona un archivo en uno de los formatos aceptados.'],
  422: ['Revisa los datos de la solicitud', 'Corrige los campos indicados y vuelve a enviar.'],
  423: ['Cuenta bloqueada temporalmente', 'Espera a que termine el bloqueo antes de volver a iniciar sesión.'],
  429: ['Demasiados intentos', 'Espera unos minutos antes de volver a intentarlo.'],
  500: ['Algo falló al cargar', 'Intenta cargar esta vista de nuevo. Si el problema continúa, vuelve al inicio.'],
  502: ['Respuesta del servidor inválida', 'Inténtalo otra vez en unos minutos.'],
  503: ['Servicio temporalmente no disponible', 'Espera unos minutos y vuelve a intentarlo.'],
  504: ['El servidor no respondió a tiempo', 'Inténtalo de nuevo en unos minutos.'],
};

export const destinosError = {
  inicio: { href: '/', texto: 'Ir a la tienda' },
  panel: { href: '/dashboard', texto: 'Volver al panel' },
  login: { href: '/login', texto: 'Iniciar sesión' },
};
