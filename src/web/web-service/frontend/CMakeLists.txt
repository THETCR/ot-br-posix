#
#  Copyright (c) 2021, The OpenThread Authors.
#  All rights reserved.
#
#  Redistribution and use in source and binary forms, with or without
#  modification, are permitted provided that the following conditions are met:
#  1. Redistributions of source code must retain the above copyright
#     notice, this list of conditions and the following disclaimer.
#  2. Redistributions in binary form must reproduce the above copyright
#     notice, this list of conditions and the following disclaimer in the
#     documentation and/or other materials provided with the distribution.
#  3. Neither the name of the copyright holder nor the
#     names of its contributors may be used to endorse or promote products
#     derived from this software without specific prior written permission.
#
#  THIS SOFTWARE IS PROVIDED BY THE COPYRIGHT HOLDERS AND CONTRIBUTORS "AS IS"
#  AND ANY EXPRESS OR IMPLIED WARRANTIES, INCLUDING, BUT NOT LIMITED TO, THE
#  IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE
#  ARE DISCLAIMED. IN NO EVENT SHALL THE COPYRIGHT HOLDER OR CONTRIBUTORS BE
#  LIABLE FOR ANY DIRECT, INDIRECT, INCIDENTAL, SPECIAL, EXEMPLARY, OR
#  CONSEQUENTIAL DAMAGES (INCLUDING, BUT NOT LIMITED TO, PROCUREMENT OF
#  SUBSTITUTE GOODS OR SERVICES; LOSS OF USE, DATA, OR PROFITS; OR BUSINESS
#  INTERRUPTION) HOWEVER CAUSED AND ON ANY THEORY OF LIABILITY, WHETHER IN
#  CONTRACT, STRICT LIABILITY, OR TORT (INCLUDING NEGLIGENCE OR OTHERWISE)
#  ARISING IN ANY WAY OUT OF THE USE OF THIS SOFTWARE, EVEN IF ADVISED OF THE
#  POSSIBILITY OF SUCH DAMAGE.
#

file(GLOB_RECURSE OTBR_WEB_FRONTEND_SOURCES ${CMAKE_CURRENT_SOURCE_DIR}/src/*)

add_custom_target(otbr-web-frontend
    DEPENDS ${CMAKE_CURRENT_BINARY_DIR}/dist/otbr-app.js)

# The bundler is a native binary that npm installs. It runs without its Node.js wrapper and install script, which need
# a newer Node.js than some supported distributions have.
add_custom_command(OUTPUT ${CMAKE_CURRENT_BINARY_DIR}/dist/otbr-app.js
    COMMAND cp ${CMAKE_CURRENT_SOURCE_DIR}/package.json .
    COMMAND cp ${CMAKE_CURRENT_SOURCE_DIR}/package-lock.json .
    COMMAND ${CMAKE_COMMAND} -E copy_directory ${CMAKE_CURRENT_SOURCE_DIR}/src src
    COMMAND npm install --ignore-scripts
    COMMAND npm run build
    DEPENDS
        ${CMAKE_CURRENT_SOURCE_DIR}/package.json
        ${CMAKE_CURRENT_SOURCE_DIR}/package-lock.json
        ${OTBR_WEB_FRONTEND_SOURCES})

install(FILES
    index.html
    ${CMAKE_CURRENT_BINARY_DIR}/dist/otbr-app.js
    ${CMAKE_CURRENT_BINARY_DIR}/dist/otbr-app.js.LEGAL.txt
    DESTINATION ${OTBR_WEB_DATADIR}/frontend)

install(DIRECTORY res
    DESTINATION ${OTBR_WEB_DATADIR}/frontend)
