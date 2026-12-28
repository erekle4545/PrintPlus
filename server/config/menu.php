<?php

return [

    /**
     * menu activation status
     */
    'status' => [
        'active' => 0,
        'inactive' => 1,
    ],

    /** Places of the site where a menu item is shown; the admin chooses by the description */
    'positions' => [
        'header'       => ['id' => 1, 'description' => 'ზედა მენიუ'],
        'both'         => ['id' => 4, 'description' => 'ზედა მენიუ და ფუტერი: საიტის ნავიგაცია'],
        'footer'       => ['id' => 2, 'description' => 'ფუტერი: საიტის ნავიგაცია'],
        'footer_roles' => ['id' => 5, 'description' => 'ფუტერი: სასარგებლო ბმულები'],
        'hidden'       => ['id' => 3, 'description' => 'დამალული (საიტზე არ ჩანს)'],
    ],

    'dropdown' => [
        'types' => [
            'none'      => ['value' => '0', 'description' => 'No Dropdown'],
            'children'  => ['value' => '1', 'description' => 'Child Elements'],
        ]
    ]
];
