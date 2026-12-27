import React from "react";
import { Typography } from "antd";
import { RouteLinks } from "../../store/hooks/useRouteLinks";
import EntityList from "../../components/ui/EntityList";

const columns = () => [
    { title: 'კატეგორია', render: (_, item) => <strong>{item.category?.info?.title}</strong> },
    {
        title: 'აღწერა',
        width: 280,
        render: (_, item) => (item.info?.description
            ? <Typography.Paragraph style={{ maxWidth: 280, margin: 0 }} ellipsis={{ rows: 2 }}>{item.info.description}</Typography.Paragraph>
            : null),
    },
    {
        title: 'ფასი',
        width: 130,
        render: (_, item) => (item.sale_price
            ? (
                <>
                    <Typography.Text delete type="secondary">{item.price}</Typography.Text>{' '}
                    <Typography.Text strong type="danger">{item.sale_price}</Typography.Text>
                </>
            )
            : item.price),
    },
];

const ProductList = () => (
    <EntityList
        resource="product"
        title="ყველა პროდუქტი"
        createLink={RouteLinks.createProduct}
        nameKey="name"
        filterLabel="კატეგორია"
        filterParam="category_id"
        optionsKey="categories"
        optionLabel={(item) => item.info?.title ?? item.title ?? `კატეგორია #${item.id}`}
        columns={columns}
    />
);

export default ProductList;
