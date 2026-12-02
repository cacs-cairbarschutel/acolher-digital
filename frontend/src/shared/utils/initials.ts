/**
 * Extrai até duas iniciais de um nome completo para exibição em avatar.
 */
export function getInitials(nomeCompleto: string): string {
  const partes = nomeCompleto
    .trim()
    .split(/\s+/)
    .filter((parte) => parte.length > 0 && !/^(dr\.|dra\.|de|da|do|dos|das)$/i.test(parte));

  if (partes.length === 0) {
    return 'AD';
  }

  if (partes.length === 1) {
    return partes[0].slice(0, 2).toUpperCase();
  }

  return `${partes[0][0]}${partes[partes.length - 1][0]}`.toUpperCase();
}
