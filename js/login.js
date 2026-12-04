document.addEventListener("DOMContentLoaded", async () => {

    

    const formulario = document.getElementById("formLogin");
    const loginAdmin = document.getElementById("loginAdmin");
    const panelAdmin = document.getElementById("panelAdmin");
    const mensajeLogin = document.getElementById("mensajeLogin");
    const botonCerrar = document.getElementById("cerrarSesion");

   

    async function verificarAcceso() {

        try {

            const { data: { user }, error: errorUsuario } =
                await supabaseClient.auth.getUser();

            if (errorUsuario) {
                throw errorUsuario;
            }

            
            if (!user) {

                loginAdmin.hidden = false;
                panelAdmin.hidden = true;

                return false;
            }

            
            const { data: perfil, error: errorPerfil } =
                await supabaseClient
                    .from("perfiles")
                    .select("id, nombre, rol")
                    .eq("id", user.id)
                    .maybeSingle();

            if (errorPerfil) {
                throw errorPerfil;
            }

            
            if (!perfil || perfil.rol !== "admin") {

                await supabaseClient.auth.signOut();

                loginAdmin.hidden = false;
                panelAdmin.hidden = true;

                mensajeLogin.textContent =
                    "Esta cuenta no tiene permisos de administrador.";

                return false;
            }

            
            loginAdmin.hidden = true;
            panelAdmin.hidden = false;

            return true;

        } catch (error) {

            console.error("Error al verificar acceso:", error);

            loginAdmin.hidden = false;
            panelAdmin.hidden = true;

            mensajeLogin.textContent =
                "No se pudo verificar el acceso. Intenta nuevamente.";

            return false;
        }
    }


    if (formulario) {

        formulario.addEventListener("submit", async (evento) => {

            evento.preventDefault();

            const correo =
                document.getElementById("correoAdmin").value.trim();

            const password =
                document.getElementById("passwordAdmin").value;

            mensajeLogin.textContent = "Verificando acceso...";

            try {

                const { error } =
                    await supabaseClient.auth.signInWithPassword({
                        email: correo,
                        password: password
                    });

                if (error) {
                    mensajeLogin.textContent =
                        "Correo o contraseña incorrectos.";
                    console.error("Error al iniciar sesión:", error);
                    return;
                }

                const accesoAutorizado = await verificarAcceso();

                if (accesoAutorizado) {
                    mensajeLogin.textContent = "";
                }

            } catch (error) {

                console.error("Error de inicio de sesión:", error);

                mensajeLogin.textContent =
                    "Ocurrió un error al iniciar sesión.";
            }

        });

    }


    if (botonCerrar) {

        botonCerrar.addEventListener("click", async () => {

            botonCerrar.disabled = true;

            const { error } = await supabaseClient.auth.signOut();

            if (error) {

                console.error("Error al cerrar sesión:", error);

                alert("No se pudo cerrar la sesión.");

                botonCerrar.disabled = false;

                return;
            }

            
            window.location.href = "index.html";

        });

    }


    await verificarAcceso();

});