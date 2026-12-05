import { DetalleCatalogo } from '../../../../components/tienda/DetalleCatalogo';

export const metadata = { title: 'Ficha del producto' };

export default function ProductoPage({ params }) {
  return <DetalleCatalogo key={params.slug} slug={params.slug} />;
}
