// En las pruebas los tokens son de usuarios ficticios: se acepta lo que diga el
// token sin consultar la base. La comprobación real se prueba en
// tests/integration/sesion.routes.test.js y tests/unit/sesion.service.test.js.

jest.mock('../../src/services/sesion.service', () => ({
  usuarioDeSesion: async (datos) => datos,
}));
