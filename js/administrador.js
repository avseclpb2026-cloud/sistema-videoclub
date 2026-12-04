document.addEventListener("DOMContentLoaded", () => {

    const formulario = document.getElementById("formularioPelicula");
    const lista = document.getElementById("listaPeliculasAdmin");

    const nombre = document.getElementById("nombrePelicula");
    const genero = document.getElementById("generoPelicula");
    const precio = document.getElementById("precioPelicula");
    const cantidad = document.getElementById("cantidadPelicula");
    const descripcion = document.getElementById("descripcionPelicula");

    const imagen = document.getElementById("imagenPelicula");
    const vistaPrevia = document.getElementById("vistaPreviaPelicula");

    if (!formulario || !lista || !imagen || !vistaPrevia) {
        console.error("No se encontraron todos los elementos del formulario.");
        return;
    }

    let idEditando = null;
    let imagenActual = null;
    let urlPrevia = null;

    const MAX_TAMANO = 5 * 1024 * 1024;

    const TIPOS_PERMITIDOS = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    // =====================================
    // BOTON PARA QUITAR FOTOGRAFIA
    // =====================================

    const botonQuitarImagen = document.createElement("button");

    botonQuitarImagen.type = "button";
    botonQuitarImagen.textContent = "Quitar fotografía";
    botonQuitarImagen.hidden = true;

    botonQuitarImagen.style.display = "block";
    botonQuitarImagen.style.margin = "10px 0";
    botonQuitarImagen.style.padding = "9px 15px";
    botonQuitarImagen.style.background = "#b91c1c";
    botonQuitarImagen.style.color = "white";
    botonQuitarImagen.style.border = "none";
    botonQuitarImagen.style.borderRadius = "6px";
    botonQuitarImagen.style.cursor = "pointer";

    vistaPrevia.insertAdjacentElement(
        "afterend",
        botonQuitarImagen
    );

    // =====================================
    // VISTA PREVIA DE LA IMAGEN
    // =====================================

    imagen.addEventListener("change", () => {

        const archivo = imagen.files[0];

        if (urlPrevia) {
            URL.revokeObjectURL(urlPrevia);
            urlPrevia = null;
        }

        if (!archivo) {
            mostrarImagenActual();
            return;
        }

        if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
            alert("Solo puedes seleccionar imágenes JPG, PNG o WEBP.");
            imagen.value = "";
            mostrarImagenActual();
            return;
        }

        if (archivo.size > MAX_TAMANO) {
            alert("La imagen no puede superar los 5 MB.");
            imagen.value = "";
            mostrarImagenActual();
            return;
        }

        urlPrevia = URL.createObjectURL(archivo);

        vistaPrevia.src = urlPrevia;
        vistaPrevia.hidden = false;

        botonQuitarImagen.hidden = true;
    });

    function mostrarImagenActual() {

        if (imagenActual) {
            vistaPrevia.src = imagenActual;
            vistaPrevia.hidden = false;
            botonQuitarImagen.hidden = false;
        } else {
            vistaPrevia.removeAttribute("src");
            vistaPrevia.hidden = true;
            botonQuitarImagen.hidden = true;
        }
    }

    // =====================================
    // QUITAR FOTOGRAFIA DEL FORMULARIO
    // =====================================

    botonQuitarImagen.addEventListener("click", () => {

        const confirmar = confirm(
            "¿Quieres quitar la fotografía de esta película?"
        );

        if (!confirmar) return;

        imagenActual = null;
        imagen.value = "";

        if (urlPrevia) {
            URL.revokeObjectURL(urlPrevia);
            urlPrevia = null;
        }

        vistaPrevia.removeAttribute("src");
        vistaPrevia.hidden = true;

        botonQuitarImagen.hidden = true;

        alert(
            "Fotografía marcada para eliminar. Pulsa Guardar cambios para confirmar."
        );
    });

    // =====================================
    // OBTENER RUTA DE IMAGEN EN STORAGE
    // =====================================

    function obtenerRutaImagen(url) {

        if (!url) return null;

        const marcador =
            "/storage/v1/object/public/posters-peliculas/";

        const posicion = url.indexOf(marcador);

        if (posicion === -1) return null;

        const ruta = url
            .substring(posicion + marcador.length)
            .split("?")[0];

        return decodeURIComponent(ruta);
    }

    // =====================================
    // ELIMINAR IMAGEN DE STORAGE
    // =====================================

    async function eliminarImagenStorage(url) {

        const ruta = obtenerRutaImagen(url);

        if (!ruta) {
            console.warn("No se pudo identificar la ruta de la imagen.");
            return;
        }

        const { error } = await supabaseClient
            .storage
            .from("posters-peliculas")
            .remove([ruta]);

        if (error) {
            console.error("Error al eliminar fotografía:", error);
            alert(
                "La película se actualizó, pero no se pudo eliminar la fotografía antigua de Storage."
            );
        }
    }

    // =====================================
    // SUBIR IMAGEN A SUPABASE STORAGE
    // =====================================

    async function subirImagen(archivo) {

        const extension = archivo.name.split(".").pop().toLowerCase();

        const nombreArchivo =
            Date.now() + "-" +
            Math.random().toString(36).substring(2, 10) +
            "." + extension;

        const ruta = "peliculas/" + nombreArchivo;

        const { error } = await supabaseClient
            .storage
            .from("posters-peliculas")
            .upload(ruta, archivo, {
                cacheControl: "3600",
                upsert: false,
                contentType: archivo.type
            });

        if (error) {
            console.error("Error al subir imagen:", error);
            throw error;
        }

        const { data } = supabaseClient
            .storage
            .from("posters-peliculas")
            .getPublicUrl(ruta);

        return data.publicUrl;
    }

    // =====================================
    // CARGAR PELICULAS
    // =====================================

    async function cargarPeliculas() {

        lista.textContent = "Cargando películas...";

        const { data: peliculas, error } = await supabaseClient
            .from("peliculas")
            .select("*")
            .order("id", { ascending: false });

        if (error) {
            console.error("Error al cargar:", error);
            lista.textContent = "Error al cargar películas.";
            return;
        }

        lista.replaceChildren();

        if (!peliculas || peliculas.length === 0) {
            lista.textContent = "Todavía no hay películas registradas.";
            return;
        }

        peliculas.forEach(pelicula => {

            const tarjeta = document.createElement("div");
            tarjeta.className = "pelicula-admin";

            if (pelicula.imagen_url) {

                const foto = document.createElement("img");

                foto.src = pelicula.imagen_url;
                foto.alt = "Póster de " + pelicula.nombre;
                foto.loading = "lazy";

                foto.style.width = "120px";
                foto.style.height = "170px";
                foto.style.objectFit = "cover";
                foto.style.borderRadius = "8px";

                tarjeta.appendChild(foto);
            }

            const titulo = document.createElement("h3");
            titulo.textContent = pelicula.nombre;

            const datos = document.createElement("p");
            datos.textContent =
                "Género: " + pelicula.genero +
                " | Precio: Bs. " + pelicula.precio +
                " | Cantidad: " + pelicula.cantidad;

            const detalle = document.createElement("p");
            detalle.textContent =
                pelicula.descripcion || "Sin descripción";

            const estado = document.createElement("p");
            estado.textContent =
                pelicula.activo ? "Estado: Activa" : "Estado: Inactiva";

            const botonEditar = document.createElement("button");
            botonEditar.type = "button";
            botonEditar.textContent = "Editar";
            botonEditar.dataset.accion = "editar";
            botonEditar.dataset.id = pelicula.id;

            const botonEliminar = document.createElement("button");
            botonEliminar.type = "button";
            botonEliminar.textContent = "Eliminar";
            botonEliminar.dataset.accion = "eliminar";
            botonEliminar.dataset.id = pelicula.id;

            tarjeta.append(
                titulo,
                datos,
                detalle,
                estado,
                botonEditar,
                botonEliminar
            );

            lista.appendChild(tarjeta);
        });
    }

    // =====================================
    // REGISTRAR O ACTUALIZAR PELICULA
    // =====================================

    formulario.addEventListener("submit", async (evento) => {

        evento.preventDefault();

        const estabaEditando = idEditando !== null;
        const idActual = idEditando;
        const imagenAnterior = imagenActual;

        const datosPelicula = {
            nombre: nombre.value.trim(),
            genero: genero.value.trim(),
            precio: Number(precio.value),
            cantidad: Number(cantidad.value),
            descripcion: descripcion.value.trim()
        };

        if (
            !datosPelicula.nombre ||
            !datosPelicula.genero ||
            precio.value === "" ||
            cantidad.value === "" ||
            !Number.isFinite(datosPelicula.precio) ||
            !Number.isInteger(datosPelicula.cantidad) ||
            datosPelicula.precio < 0 ||
            datosPelicula.cantidad < 0
        ) {
            alert("Completa los campos correctamente.");
            return;
        }

        const archivo = imagen.files[0];

        if (archivo) {

            if (!TIPOS_PERMITIDOS.includes(archivo.type)) {
                alert("Selecciona una imagen JPG, PNG o WEBP.");
                return;
            }

            if (archivo.size > MAX_TAMANO) {
                alert("La imagen no puede superar los 5 MB.");
                return;
            }
        }

        const boton = formulario.querySelector('button[type="submit"]');

        if (boton) {
            boton.disabled = true;
            boton.textContent = "Guardando...";
        }

        let imagenNuevaSubida = null;

        try {

            if (archivo) {

                imagenNuevaSubida = await subirImagen(archivo);
                datosPelicula.imagen_url = imagenNuevaSubida;

            } else {

                datosPelicula.imagen_url = imagenActual;

            }

            let resultado;

            if (estabaEditando) {

                resultado = await supabaseClient
                    .from("peliculas")
                    .update(datosPelicula)
                    .eq("id", idActual);

            } else {

                resultado = await supabaseClient
                    .from("peliculas")
                    .insert([{
                        ...datosPelicula,
                        activo: true
                    }]);
            }

            if (resultado.error) {
                throw resultado.error;
            }

            // ELIMINAR LA FOTO ANTERIOR SI FUE CAMBIADA O QUITADA

            if (
                estabaEditando &&
                imagenAnterior &&
                imagenAnterior !== datosPelicula.imagen_url
            ) {
                await eliminarImagenStorage(imagenAnterior);
            }

            alert(
                estabaEditando
                    ? "Película actualizada correctamente."
                    : "Película registrada correctamente."
            );

            formulario.reset();

            await cargarPeliculas();

        } catch (error) {

            console.error("Error al guardar película:", error);

            // LIMPIAR FOTO NUEVA SI NO SE PUDO GUARDAR EN LA BASE DE DATOS

            if (imagenNuevaSubida) {
                await eliminarImagenStorage(imagenNuevaSubida);
            }

            alert(
                "No se pudo guardar la película. Revisa la consola del navegador."
            );

        } finally {

            if (boton) {
                boton.disabled = false;
                boton.textContent =
                    idEditando !== null
                        ? "Guardar cambios"
                        : "Registrar película";
            }
        }
    });

    // =====================================
    // EDITAR O ELIMINAR
    // =====================================

    lista.addEventListener("click", async (evento) => {

        const boton = evento.target.closest("button[data-accion]");

        if (!boton) return;

        const id = boton.dataset.id;
        const accion = boton.dataset.accion;

        if (accion === "editar") {

            const { data: pelicula, error } = await supabaseClient
                .from("peliculas")
                .select("*")
                .eq("id", id)
                .single();

            if (error || !pelicula) {
                console.error("Error al obtener película:", error);
                alert("No se pudo obtener la película.");
                return;
            }

            nombre.value = pelicula.nombre;
            genero.value = pelicula.genero;
            precio.value = pelicula.precio;
            cantidad.value = pelicula.cantidad;
            descripcion.value = pelicula.descripcion || "";

            imagen.value = "";
            imagenActual = pelicula.imagen_url || null;

            if (urlPrevia) {
                URL.revokeObjectURL(urlPrevia);
                urlPrevia = null;
            }

            mostrarImagenActual();

            idEditando = pelicula.id;

            const botonGuardar =
                formulario.querySelector('button[type="submit"]');

            if (botonGuardar) {
                botonGuardar.textContent = "Guardar cambios";
            }

            formulario.scrollIntoView({ behavior: "smooth" });
        }

        if (accion === "eliminar") {

            const confirmar = confirm(
                "¿Seguro que deseas eliminar esta película del catálogo?"
            );

            if (!confirmar) return;

            const { error } = await supabaseClient
                .from("peliculas")
                .update({ activo: false })
                .eq("id", id);

            if (error) {
                console.error("Error al eliminar:", error);
                alert("No se pudo eliminar la película.");
                return;
            }

            alert("Película retirada del catálogo.");

            await cargarPeliculas();
        }
    });

    // =====================================
    // LIMPIAR FORMULARIO
    // =====================================

    formulario.addEventListener("reset", () => {

        idEditando = null;
        imagenActual = null;

        if (urlPrevia) {
            URL.revokeObjectURL(urlPrevia);
            urlPrevia = null;
        }

        vistaPrevia.removeAttribute("src");
        vistaPrevia.hidden = true;

        botonQuitarImagen.hidden = true;

        const botonGuardar =
            formulario.querySelector('button[type="submit"]');

        if (botonGuardar) {
            botonGuardar.textContent = "Registrar película";
        }
    });

    // =====================================
    // CARGAR CUANDO HAYA SESION
    // =====================================

    supabaseClient.auth.onAuthStateChange((evento, sesion) => {

        if (sesion) {
            cargarPeliculas();
        }

    });

});