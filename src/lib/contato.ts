export const WHATSAPP_NUMERO = "5585998431249";

const MENSAGEM_PADRAO = "Olá! Vim pelo site da Someli e gostaria de falar com um contador.";

/** Abre o WhatsApp do escritório com a mensagem já escrita. */
export const whatsappComTexto = (texto: string) =>
  `https://wa.me/${WHATSAPP_NUMERO}?text=${encodeURIComponent(texto)}`;

export const WHATSAPP_URL = whatsappComTexto(MENSAGEM_PADRAO);

export const INSTAGRAM_URL = "https://www.instagram.com/somelicontabilidade/";

export const AVALIACOES_GOOGLE_URL =
  "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent("Someli Assessoria Contábil");

/** Sistema interno do escritório (login da equipe). Por enquanto só existe a área do contador. */
export const AREA_CONTADOR_URL = "https://someli-contabilidade.vercel.app/";
