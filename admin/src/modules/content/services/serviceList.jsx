import React, { useContext } from "react";
import { Context } from "../../../store/context/context";
import { translate } from "../../../store/hooks/useMix";
import { RouteLinks } from "../../../store/hooks/useRouteLinks";
import EntityList from "../../../components/ui/EntityList";

const ServiceList = () => {
    const { state } = useContext(Context);

    return (
        <EntityList
            resource="service"
            title={translate('allPost', state.lang.code)}
            createLink={RouteLinks.createServices}
            filterLabel="კატეგორია"
            filterParam="template_id"
            optionsKey="categories"
            optionLabel={(item) => item.info?.title ?? `კატეგორია #${item.id}`}
        />
    );
};

export default ServiceList;
