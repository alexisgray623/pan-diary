// 1. helper functions

// select an html element using its selector
function $(selector) {
    return document.querySelector(selector);
}

// get today's date
function today() {
    return new Date().toLocaleDateString('en-CA');
}

// generate a unique id for each product
function uid() {
    return crypto.randomUUID();
}

// prevent user input from being interpreted as html
function safe(text) {
    const characters = {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#39;'
    };

    return String(text ?? '').replace(
        /[&<>"']/g,
        character => characters[character]
    );
}

// format a date so it is readable to the user
function date(value) {
    const dateValue = value.length === 10
        ? value + 'T12:00:00'
        : value;

    return new Date(dateValue).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric'
    });
}

// calculate a date a certain number of days ago
function daysAgo(numberOfDays) {
    const currentDate = new Date();

    currentDate.setDate(
        currentDate.getDate() - numberOfDays
    );

    return currentDate.toISOString();
}


// 2. sample products

// sample data for when the application is first opened
// each array contains the name, brand, category, container type,
// progress percentage, age in days, and optional status

const sampleProducts = [
    ['Petal blush', 'Sample collection', 'Makeup', 'compact', 46, 32],
    ['Everyday lip tint', 'Sample collection', 'Makeup', 'lipstick', 72, 51],
    ['Daily face serum', 'Sample collection', 'Skincare', 'bottle', 35, 22],
    ['Soft-focus powder', 'Sample collection', 'Makeup', 'compact', 18, 14],
    ['Hydrating hand cream', 'Sample collection', 'Skincare', 'tube', 60, 39],
    ['Night repair mask', 'Sample collection', 'Skincare', 'jar', 12, 9],
    ['Gentle cleanser', 'Sample collection', 'Skincare', 'tube', 100, 64, 'empties'],
    ['Old lip balm', 'Sample collection', 'Makeup', 'lipstick', 24, 54, 'discards']
];

// convert each sample array into a product object
const seed = sampleProducts.map(function (sample) {

    const [
        name,
        brand,
        category,
        type,
        progress,
        age,
        status = 'vanity'
    ] = sample;

    return {
        id: uid(),
        name: name,
        brand: brand,
        category: category,
        type: type,
        progress: progress,
        start: daysAgo(age).slice(0, 10),
        status: status,

        // active products do not have a closing date
        closed: status === 'vanity'
            ? null
            : daysAgo(4),

        notes: 'Example product — edit or remove to make this vanity yours.',

        // store previous progress updates
        history: [
            {
                date: daysAgo(age),
                progress: 0
            },
            {
                date: daysAgo(status === 'vanity' ? 1 : 4),
                progress: progress
            }
        ]
    };
});


// 3. data storage and application state

// main array containing all products
let items;

// retrieve previously saved products from browser storage
try {
    const savedProducts = localStorage.getItem('pan-diary-v1');

    items = JSON.parse(savedProducts) || seed;

} catch {
    // use sample products if saved data cannot be retrieved
    items = seed;
}

// currently selected navigation tab
let tab = 'vanity';

// currently selected product category
let filter = 'All';

// currently selected date range for archived products
let range = 'All time';

// id of the product being edited
// null means a new product is being added
let edited = null;

// save the product array to browser storage
// stringify converts the array into a string for storage
function persist() {
    localStorage.setItem(
        'pan-diary-v1',
        JSON.stringify(items)
    );
}


// 4. product illustrations

// colors for each product container
// each array contains a background, dark, and light color
const palette = {
    compact: ['#f3dfe6', '#af6d83', '#e2aab4'],
    lipstick: ['#f5e3e7', '#89516a', '#c88092'],
    bottle: ['#eaece1', '#8b9a7e', '#d4d9bd'],
    tube: ['#eee4d9', '#b69980', '#f4e7d4'],
    jar: ['#e9e1ef', '#9782aa', '#ccb9dc']
};

// generate an svg illustration based on the product type
function art(product) {

    // retrieve the colors for the selected product type
    // use the jar colors if the product type is not recognized
    const [
        background,
        dark,
        light
    ] = palette[product.type] || palette.jar;

    let shape = '';

    // determine which container to draw
    switch (product.type) {

        // powder or blush compact
        case 'compact': {

            // increase the exposed pan size as progress increases
            const panRadius = Math.max(
                2,
                Math.sqrt(product.progress / 100) * 27
            );

            shape = `
                <circle cx="80" cy="70" r="42"
                    fill="${dark}"/>

                <circle cx="80" cy="67" r="35"
                    fill="#fff4ed"
                    stroke="${dark}"
                    stroke-width="2"/>

                <circle cx="80" cy="67" r="29"
                    fill="${light}"/>

                <circle cx="80" cy="67"
                    r="${panRadius}"
                    fill="#e9ded9"/>
            `;

            break;
        }

        // lipstick container
        case 'lipstick':

            shape = `
                <rect x="58" y="58" width="41" height="52"
                    rx="6" fill="${dark}"/>

                <rect x="62" y="51" width="33" height="12"
                    rx="2" fill="#d5b39a"/>

                <path d="M65 51V27Q65 18 92 9V51Z"
                    fill="${light}"/>

                <rect x="62" y="98" width="33" height="3"
                    fill="#f3d3cc"/>
            `;

            break;

        // serum or skincare bottle
        case 'bottle': {

            // calculate the used portion of the bottle
            const usedHeight = 68 * product.progress / 100;

            shape = `
                <rect x="53" y="47" width="54" height="68"
                    rx="12" fill="${light}"
                    stroke="${dark}" stroke-width="1.5"/>

                <rect x="53" y="47" width="54"
                    height="${usedHeight}"
                    rx="12" fill="#fff" opacity=".45"/>

                <rect x="65" y="28" width="30" height="22"
                    rx="4" fill="${dark}"/>

                <rect x="75" y="12" width="10" height="19"
                    rx="5" fill="${dark}"/>

                <rect x="60" y="69" width="40" height="25"
                    rx="2" fill="#faf6ef"/>

                <path d="M69 79h22m-18 6h14"
                    stroke="${dark}"/>
            `;

            break;
        }

        // cream or cleanser tube
        case 'tube':

            shape = `
                <path d="M52 20Q80 14 108 20L96 96H64Z"
                    fill="${light}"
                    stroke="${dark}" stroke-width="1.5"/>

                <rect x="64" y="95" width="32" height="18"
                    rx="3" fill="${dark}"/>

                <path d="M58 26h44M70 48h20m-17 7h14"
                    stroke="${dark}" stroke-width="2"/>

                <circle cx="80" cy="75" r="9"
                    fill="#fff8ed" opacity=".8"/>
            `;

            break;

        // skincare jar or default container
        default:

            shape = `
                <rect x="39" y="56" width="82" height="56"
                    rx="13" fill="${light}"/>

                <rect x="36" y="42" width="88" height="22"
                    rx="5" fill="${dark}"/>

                <rect x="52" y="72" width="56" height="23"
                    rx="3" fill="#fff8f3"/>

                <path d="M65 81h30m-24 6h18"
                    stroke="${dark}"/>
            `;
    }

    // return the completed illustration as html
    return `
        <div class="art" style="--art:${background}">

            <span class="tag">
                ${safe(product.category)}
            </span>

            <svg viewBox="0 0 160 132" aria-hidden="true">

                <ellipse cx="80" cy="119" rx="49" ry="5"
                    fill="${dark}" opacity=".16"/>

                <g>${shape}</g>

                <path
                    d="M130 25l2 6 6 2-6 2-2 6-2-6-6-2 6-2z"
                    fill="${dark}" opacity=".65"/>

            </svg>

        </div>
    `;
}


// 5. notifications

// display a temporary message after a user performs an action
function toast(message) {

    // update the notification text
    $('#toast').textContent = message;

    // make the notification visible
    $('#toast').classList.add('show');

    // cancel the previous notification timer
    clearTimeout(toast.t);

    // hide the notification after 2.3 seconds
    toast.t = setTimeout(function () {
        $('#toast').classList.remove('show');
    }, 2300);
}


// 6. render the application

// update the website whenever products or filters change
function render() {

    // separate products based on their current status
    const active = items.filter(function (product) {
        return product.status === 'vanity';
    });

    const empty = items.filter(function (product) {
        return product.status === 'empties';
    });

    const discarded = items.filter(function (product) {
        return product.status === 'discards';
    });

    // update the number of products displayed in each tab
    $('#nav-count').textContent = active.length;
    $('#empty-count').textContent = empty.length;
    $('#discard-count').textContent = discarded.length;


    // page headings for each navigation tab
    const titles = {
        vanity: [
            'MY VANITY',
            'Your virtual vanity',
            'On your vanity',
            'Your current products, one pan at a time.'
        ],

        empties: [
            'EMPTIES BIN',
            'Look what you finished',
            'Your empties',
            'Celebrate every finished product.'
        ],

        discards: [
            'DISCARDS',
            'Time to let go',
            'Your discards',
            'Make space for what you truly love.'
        ]
    };

    // retrieve the headings for the current tab
    const currentTitles = titles[tab];

    $('#crumb').textContent = currentTitles[0];

    $('#title').innerHTML =
        currentTitles[1] + '<span>.</span>';

    $('#section-title').textContent = currentTitles[2];
    $('#section-sub').textContent = currentTitles[3];

    // display a different subtitle depending on the current tab
    if (tab === 'vanity') {
        $('#subtitle').textContent =
            'Use what you love, love what you own. Every little bit counts.';
    } else {
        $('#subtitle').textContent = currentTitles[3];
    }


    // highlight the currently selected navigation button
    document.querySelectorAll('nav button').forEach(
        function (button) {
            button.classList.toggle(
                'selected',
                button.dataset.tab === tab
            );
        }
    );


    // calculate the total progress of all active products
    const totalProgress = active.reduce(
        function (total, product) {
            return total + product.progress;
        },
        0
    );

    // calculate average progress
    // check the array length to avoid dividing by zero
    let averageProgress = '0%';

    if (active.length > 0) {
        averageProgress =
            Math.round(totalProgress / active.length) + '%';
    }

    // statistics displayed at the top of the page
    const statistics = [
        ['Active products', active.length, '▦'],
        ['Average used', averageProgress, '◔'],
        ['Finished', empty.length, '✧'],
        ['Let go', discarded.length, '◇']
    ];

    // convert each statistic into an html element
    $('#stats').innerHTML = statistics.map(
        function ([label, value, icon]) {
            return `
                <div class="stat">
                    <small>${label}</small>
                    <span>${icon}</span>
                    <strong>${value}</strong>
                </div>
            `;
        }
    ).join('');


    // available product categories
    const categories = [
        'All',
        'Makeup',
        'Skincare',
        'Haircare',
        'Fragrance',
        'Other'
    ];

    // available date ranges for finished and discarded products
    const dateRanges = [
        'All time',
        '1 month',
        '3 months',
        '6 months',
        '12 months'
    ];

    // vanity uses category filters
    // empties and discards use date filters
    const options = tab === 'vanity'
        ? categories
        : dateRanges;

    const selectedFilter = tab === 'vanity'
        ? filter
        : range;

    // generate the filter buttons
    $('#filters').innerHTML = options.map(
        function (option) {

            const activeClass = option === selectedFilter
                ? 'active'
                : '';

            return `
                <button
                    class="filter ${activeClass}"
                    data-filter="${option}">
                    ${option}
                </button>
            `;
        }
    ).join('');


    // retrieve products belonging to the current tab
    let list = items.filter(function (product) {
        return product.status === tab;
    });

    // filter active products by category
    if (tab === 'vanity' && filter !== 'All') {

        list = list.filter(function (product) {
            return product.category === filter;
        });
    }

    // filter archived products by date range
    if (tab !== 'vanity' && range !== 'All time') {

        const cutoff = new Date();

        // extract the number of months from the selected range
        const numberOfMonths = parseInt(range);

        // calculate the earliest date to include
        cutoff.setMonth(
            cutoff.getMonth() - numberOfMonths
        );

        // only include products archived after the cutoff date
        list = list.filter(function (product) {
            return new Date(product.closed) >= cutoff;
        });
    }


    // retrieve the user's search input
    // lowercase makes the search case insensitive
    const query = $('#search').value.toLowerCase().trim();

    // search by product name, brand, or category
    list = list.filter(function (product) {

        const searchableText =
            product.name + ' ' +
            product.brand + ' ' +
            product.category;

        return searchableText.toLowerCase().includes(query);
    });


    // display product cards if matching products exist
    if (list.length > 0) {

        $('#grid').innerHTML = list.map(function (product) {

            // display start dates for active products
            // display closing dates for archived products
            const dateLabel = tab === 'vanity'
                ? 'Started'
                : 'Archived';

            const productDate = tab === 'vanity'
                ? product.start
                : product.closed;

            // generate the html for each product card
            return `
                <button class="card" data-id="${product.id}">

                    ${art(product)}

                    <div class="card-body">

                        <div class="brandname">
                            ${safe(product.brand || 'My collection')}
                        </div>

                        <h3>${safe(product.name)}</h3>

                        <div class="progress-label">
                            <span>Used</span>
                            <strong>${product.progress}%</strong>
                        </div>

                        <div class="bar">
                            <i style="width:${product.progress}%"></i>
                        </div>

                        <div class="card-meta">
                            <span>${dateLabel}</span>
                            <span>${date(productDate)}</span>
                        </div>

                    </div>

                </button>
            `;

        }).join('');

    } else {

        // display a message if no products match the filters
        $('#grid').innerHTML = `
            <div class="empty">
                <h2>Nothing here yet</h2>
                <p>
                    Add a product or adjust your filters to get started.
                </p>
            </div>
        `;
    }
}


// 7. add and edit product form

// open the form for adding or editing a product
function openEditor(product) {

    // store the product id if editing an existing product
    edited = product?.id || null;

    // clear previous form values
    $('#form').reset();

    // update the form heading
    $('#modal-title').textContent = product
        ? 'Edit product'
        : 'Add a product';

    // retrieve all form fields
    const formFields = $('#form').elements;

    // use today's date as the default start date
    formFields.start.value = today();

    // populate the form with existing values when editing
    if (product) {

        const fields = [
            'name',
            'brand',
            'category',
            'type',
            'start',
            'progress',
            'notes'
        ];

        for (const field of fields) {
            formFields[field].value = product[field];
        }
    }

    // open the form dialog
    $('#editor').showModal();
}


// 8. product details

// display information about an individual product
function showDetail(id) {

    // find the product using its unique id
    const product = items.find(function (item) {
        return item.id === id;
    });

    // stop if the product does not exist
    if (!product) {
        return;
    }

    // determine whether the product is still active
    const isActive = product.status === 'vanity';


    // generate the progress update section
    let updateSection = '';

    if (isActive) {

        // active products can have their progress updated
        updateSection = `
            <div class="update">

                <label for="slider">Update</label>

                <input
                    id="slider"
                    type="range"
                    min="0"
                    max="100"
                    value="${product.progress}">

                <strong id="slider-val">
                    ${product.progress}%
                </strong>

                <button class="primary" data-action="log">
                    Log
                </button>

            </div>
        `;

    } else {

        // archived products display their closing date instead
        updateSection = `
            <p class="detail-note">
                Archived ${date(product.closed)}
            </p>
        `;
    }


    // generate the progress history
    // copy the array before reversing so the original order is preserved
    const progressHistory = [...product.history]
        .reverse()
        .map(function (entry) {

            // format the time of each progress update
            const entryTime = new Date(entry.date)
                .toLocaleTimeString([], {
                    hour: 'numeric',
                    minute: '2-digit'
                });

            return `
                <div>
                    <span>
                        ${date(entry.date)} · ${entryTime}
                    </span>

                    <strong>${entry.progress}%</strong>
                </div>
            `;
        })
        .join('');


    // determine which action buttons should be displayed
    let actionButtons = '';

    if (isActive) {

        // active products can be discarded or marked empty
        actionButtons = `
            <button class="secondary danger" data-action="discard">
                Discard
            </button>

            <button class="primary" data-action="finish">
                Mark empty
            </button>
        `;

    } else {

        // archived products can be restored to the vanity
        actionButtons = `
            <button class="secondary" data-action="restore">
                Restore to vanity
            </button>
        `;
    }


    // generate the complete product detail dialog
    $('#detail-body').innerHTML = `

        <div class="modal-header">

            <div>
                <span class="eyebrow">
                    ${safe(product.brand || 'MY COLLECTION')}
                </span>

                <h2>${safe(product.name)}</h2>
            </div>

            <button
                class="close"
                data-action="close"
                aria-label="Close">
                ×
            </button>

        </div>

        <div class="detail-art">
            ${art(product)}
        </div>

        <div class="progress-label">
            <span>Progress used</span>
            <strong>${product.progress}%</strong>
        </div>

        <div class="bar">
            <i style="width:${product.progress}%"></i>
        </div>

        <p class="detail-note">
            ${safe(product.notes || 'No notes yet.')}
        </p>

        <small>
            Started ${date(product.start)}
        </small>

        ${updateSection}

        <div class="history">
            <h3>Progress history</h3>
            ${progressHistory}
        </div>

        <div class="modal-actions">

            <button class="secondary" data-action="edit">
                Edit
            </button>

            ${actionButtons}

            <button class="secondary danger" data-action="remove">
                Remove
            </button>

        </div>
    `;

    // store the selected product id on the dialog
    $('#detail').dataset.id = id;

    // open the dialog if it is not already open
    if (!$('#detail').open) {
        $('#detail').showModal();
    }
}


// 9. navigation and filter event handlers

// handle clicks on the navigation tabs
$('#nav').onclick = function (event) {

    // identify which navigation button was clicked
    const button = event.target.closest('[data-tab]');

    if (button) {

        // update the selected tab
        tab = button.dataset.tab;

        // reset filters and search when switching tabs
        filter = 'All';
        range = 'All time';
        $('#search').value = '';

        // update the page
        render();
    }
};


// handle clicks on category and date filters
$('#filters').onclick = function (event) {

    const selectedFilter = event.target.dataset.filter;

    if (selectedFilter) {

        if (tab === 'vanity') {
            filter = selectedFilter;
        } else {
            range = selectedFilter;
        }

        render();
    }
};


// update search results whenever the user types
$('#search').oninput = render;


// open an empty product form when the add button is clicked
$('#add').onclick = function () {
    openEditor();
};


// open product details when a product card is clicked
$('#grid').onclick = function (event) {

    const button = event.target.closest('[data-id]');

    if (button) {
        showDetail(button.dataset.id);
    }
};


// close the product editor when a close button is clicked
$('#editor').onclick = function (event) {

    const isCloseButton =
        event.target.classList.contains('close') ||
        event.target.classList.contains('close-action');

    if (isCloseButton) {
        $('#editor').close();
    }
};


// 10. save a new or edited product

// handle submission of the product form
$('#form').onsubmit = function (event) {

    // prevent the browser from refreshing the page
    event.preventDefault();

    // convert the form input into a javascript object
    const values = Object.fromEntries(
        new FormData(event.target)
    );

    // convert progress from a string into a number
    values.progress = Number(values.progress);

    // check whether an existing product is being edited
    const product = items.find(function (item) {
        return item.id === edited;
    });


    if (product) {

        // update an existing product

        // record a history entry if progress has changed
        if (product.progress !== values.progress) {

            product.history.push({
                date: new Date().toISOString(),
                progress: values.progress
            });
        }

        // replace the existing product fields with the form values
        Object.assign(product, values);

    } else {

        // create a new product object
        const newProduct = {
            ...values,
            id: uid(),
            status: 'vanity',
            closed: null,

            // create the first progress history entry
            history: [
                {
                    date: new Date().toISOString(),
                    progress: values.progress
                }
            ]
        };

        // insert the new product at the beginning of the array
        items.unshift(newProduct);

        // return to the vanity and reset the filters
        tab = 'vanity';
        filter = 'All';
        $('#search').value = '';
    }

    // save the updated product array
    persist();

    // close the product form
    $('#editor').close();

    // refresh the website
    render();

    // confirm that the product was saved
    toast('Product saved');
};


// 11. product progress slider

// update the displayed percentage when the slider moves
$('#detail').oninput = function (event) {

    if (event.target.id === 'slider') {

        $('#slider-val').textContent =
            event.target.value + '%';
    }
};


// 12. product action event handlers

// handle actions performed inside the product detail dialog
$('#detail').onclick = function (event) {

    // identify which action button was clicked
    const action = event.target.dataset.action;

    // stop if the clicked element does not have an action
    if (!action) {
        return;
    }

    // retrieve the currently selected product id
    const selectedId = $('#detail').dataset.id;

    // find the selected product in the product array
    const product = items.find(function (item) {
        return item.id === selectedId;
    });

    // stop if the product cannot be found
    if (!product) {
        return;
    }


    // close the product detail dialog
    if (action === 'close') {

        $('#detail').close();

        return;
    }


    // edit the selected product
    if (action === 'edit') {

        $('#detail').close();

        openEditor(product);

        return;
    }


    // record a new progress update
    if (action === 'log') {

        // retrieve the percentage selected on the slider
        product.progress = Number($('#slider').value);

        // add the new percentage and timestamp to the history
        product.history.push({
            date: new Date().toISOString(),
            progress: product.progress
        });

        // save the updated product
        persist();

        // refresh the main page and product details
        render();
        showDetail(product.id);

        toast('Progress logged');

        return;
    }


    // mark a product as finished
    if (action === 'finish') {

        // set progress to 100 percent
        product.progress = 100;

        // record the final progress update
        product.history.push({
            date: new Date().toISOString(),
            progress: 100
        });

        // move the product into the empties bin
        product.status = 'empties';

        // record when the product was finished
        product.closed = new Date().toISOString();

        toast('You finished a product!');
    }


    // move a product into the discards bin
    if (action === 'discard') {

        // change the status without changing its progress
        product.status = 'discards';

        // record when the product was discarded
        product.closed = new Date().toISOString();

        toast('Moved to discards');
    }


    // restore an archived product to the vanity
    if (action === 'restore') {

        // change the status back to vanity
        product.status = 'vanity';

        // remove the closing date
        product.closed = null;

        toast('Restored to vanity');
    }


    // permanently remove a product
    if (action === 'remove') {

        // ask for confirmation before deleting the product
        const confirmed = confirm(
            'Remove this product and its progress history?'
        );

        if (!confirmed) {
            return;
        }

        // create a new array excluding the selected product
        items = items.filter(function (item) {
            return item.id !== product.id;
        });

        toast('Product removed');
    }


    // save any changes made to the product array
    persist();

    // close the product detail dialog
    $('#detail').close();

    // update the website to reflect the changes
    render();
};


// 13. initialize the application

// save the initial product data to browser storage
persist();

// display the application when the page first loads
render();