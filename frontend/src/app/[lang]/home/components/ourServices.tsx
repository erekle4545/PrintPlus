'use client';
import React from 'react';
import Image from 'next/image';
import {PageData, TextPages} from "@/types/page/page";
import {getFirstImage} from "@/shared/utils/imageHelper";
import {useLanguage} from "@/context/LanguageContext";
import LocalizedLink from "@/shared/components/LocalizedLink/LocalizedLink";
import {generateSlug} from "@/shared/utils/mix";

interface OurServicesProps {
    services: PageData  | null;
}

const OurServices: React.FC<OurServicesProps> = ({ services }) => {
    const {t} = useLanguage();
    if (!services) return null;

    // component service list
    const list = () => {
        return  services?.categories.map((service, idx) => {
            // url
           const url = generateSlug(service?.info?.slug, service.id, 'c');
            // get first images
           const firstImage = getFirstImage(service.info?.covers,undefined,'original');

           return (
                <div className="col-md-6" key={idx} data-aos='fade-up'>
                    <div className="text-center h-100" style={{border: '2px solid #D4D3DA ', backgroundColor: '#FAFAFB', borderRadius: '21.27px'}}>
                        <LocalizedLink href={url} >
                            <div className='hover-zoom'>
                                <Image
                                    src={firstImage}
                                    alt={service?.info?.title || ''}
                                    width={570}
                                    height={300}
                                    className="img-fluid p-3 "
                                    sizes="(max-width: 767px) 100vw, 640px"
                                    style={{ aspectRatio: '570 / 300', objectFit: 'contain' }}
                                />
                                <h5 className='fw-bolder mt-1 mb-4'>{service?.info?.title}</h5>
                            </div>
                        </LocalizedLink>
                    </div>
                </div>
            )
        })
    }

    // return component
    return (
        <div className="container ">
            <h3 className="text-center fw-bolder mb-3" data-aos="zoom-in">{t('ourService','ჩვენი მომსახურება')}</h3>
            <div className="row g-3">
                {list()}
            </div>
        </div>
    );
};

export default OurServices;
