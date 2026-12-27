import React, { useContext } from "react";
import { Context } from "../../store/context/context";
import { translate } from "../../store/hooks/useMix";
import { RouteLinks } from "../../store/hooks/useRouteLinks";
import EntityList from "../../components/ui/EntityList";

const CategoryList = () => {
    const { state } = useContext(Context);

    return (
        <EntityList
            resource="category"
            title={translate('allCategory', state.lang.code)}
            createLink={RouteLinks.createCategory}
            filterLabel="გვერდი"
            filterParam="page_id"
            optionsKey="pages"
            optionLabel={(item) => item.info?.title ?? item.title ?? `გვერდი #${item.id}`}
            columns={() => [
                { title: 'გვერდი', render: (_, item) => item.page?.info?.title },
            ]}
        />
    );
};

export default CategoryList;
